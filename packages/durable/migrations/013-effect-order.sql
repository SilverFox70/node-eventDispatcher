ALTER TABLE nodeflow_durable.workflow_runs
  ADD COLUMN profile_version integer NOT NULL DEFAULT 1 CHECK (profile_version IN (1,2)),
  ADD COLUMN effect_digest text CHECK (effect_digest ~ '^[0-9a-f]{64}$'),
  ADD COLUMN effect_manifest text,
  ADD CONSTRAINT workflow_effect_pin CHECK (
    (profile_version=1 AND effect_digest IS NULL AND effect_manifest IS NULL) OR
    (profile_version=2 AND effect_digest IS NOT NULL AND effect_manifest IS NOT NULL
      AND jsonb_typeof(effect_manifest::jsonb)='object'
      AND effect_manifest::jsonb->>'execution'='external'
      AND effect_manifest::jsonb->>'effectDigest'=effect_digest
      AND effect_manifest::jsonb->'order'->>'runId'=run_id::text
      AND effect_manifest::jsonb->>'nodeId'=effect_manifest::jsonb->'order'->>'nodeId'
      AND effect_manifest::jsonb->'order'->>'effectDigest'=effect_digest
      AND jsonb_typeof(effect_manifest::jsonb->'binding')='object'
      AND jsonb_typeof(effect_manifest::jsonb->'orderDeclaration')='object') IS TRUE);

ALTER TABLE nodeflow_durable.steps ADD COLUMN execution_class text NOT NULL DEFAULT 'compute'
  CHECK (execution_class IN ('compute','external'));
CREATE UNIQUE INDEX single_external_delivery ON nodeflow_durable.steps(run_id,node_id) WHERE execution_class='external';

CREATE TABLE nodeflow_durable.effect_order_families (
  workspace_id text NOT NULL, provider text NOT NULL, namespace text NOT NULL,
  definition_digest text NOT NULL CHECK (definition_digest ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY(workspace_id,provider,namespace)
);
CREATE TABLE nodeflow_durable.effect_order_positions (
  position_id uuid PRIMARY KEY,
  workspace_id text NOT NULL, provider text NOT NULL, namespace text NOT NULL, resource_key text NOT NULL,
  resource_revision integer NOT NULL CHECK(resource_revision>0), business_key text NOT NULL,
  run_id uuid NOT NULL REFERENCES nodeflow_durable.workflow_runs(run_id), node_id text NOT NULL,
  policy_version text NOT NULL, effect_digest text NOT NULL CHECK(effect_digest ~ '^[0-9a-f]{64}$'),
  state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','released')),
  release_reason text CHECK(release_reason IN ('success','mismatch','no-invocation')),
  CHECK((state='open')=(release_reason IS NULL)),
  UNIQUE(workspace_id,provider,resource_key,resource_revision), UNIQUE(workspace_id,provider,business_key), UNIQUE(run_id,node_id),
  FOREIGN KEY(workspace_id,provider,resource_key) REFERENCES nodeflow_durable.external_resources,
  FOREIGN KEY(workspace_id,provider,namespace) REFERENCES nodeflow_durable.effect_order_families
);
CREATE INDEX effect_order_open ON nodeflow_durable.effect_order_positions(workspace_id,provider,resource_key,resource_revision) WHERE state='open';
ALTER TABLE nodeflow_durable.external_operations ADD COLUMN order_position_id uuid UNIQUE REFERENCES nodeflow_durable.effect_order_positions(position_id);

CREATE FUNCTION nodeflow_durable.keep_effect_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'retained effect identity' USING ERRCODE='23514'; END IF;
  IF TG_TABLE_NAME='workflow_runs' THEN
    IF (NEW.profile_version,NEW.effect_digest,NEW.effect_manifest) IS DISTINCT FROM
       (OLD.profile_version,OLD.effect_digest,OLD.effect_manifest) THEN
      RAISE EXCEPTION 'immutable effect manifest' USING ERRCODE='23514';
    END IF;
    IF OLD.profile_version=2 AND
      (NEW.run_id,NEW.workspace_id,NEW.job_id,NEW.revision_id,NEW.execution_digest,NEW.adapter_digest,NEW.input_fingerprint,NEW.input_json)
      IS DISTINCT FROM
      (OLD.run_id,OLD.workspace_id,OLD.job_id,OLD.revision_id,OLD.execution_digest,OLD.adapter_digest,OLD.input_fingerprint,OLD.input_json) THEN
      RAISE EXCEPTION 'immutable v2 admission' USING ERRCODE='23514';
    END IF;
  ELSIF TG_TABLE_NAME='effect_order_families' THEN
    IF NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'immutable ordering family' USING ERRCODE='23514'; END IF;
  ELSE
    IF (to_jsonb(NEW)-'state'-'release_reason') IS DISTINCT FROM (to_jsonb(OLD)-'state'-'release_reason') OR
       (OLD.state='released' AND NEW IS DISTINCT FROM OLD) THEN
      RAISE EXCEPTION 'immutable ordering position' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_effect_manifest BEFORE UPDATE ON nodeflow_durable.workflow_runs
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.keep_effect_identity();
CREATE TRIGGER immutable_effect_family BEFORE UPDATE OR DELETE ON nodeflow_durable.effect_order_families
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.keep_effect_identity();
CREATE TRIGGER monotonic_effect_position BEFORE UPDATE OR DELETE ON nodeflow_durable.effect_order_positions
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.keep_effect_identity();

CREATE FUNCTION nodeflow_durable.check_effect_class() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r nodeflow_durable.workflow_runs; expected text;
BEGIN
  SELECT * INTO STRICT r FROM nodeflow_durable.workflow_runs WHERE run_id=NEW.run_id;
  expected := CASE WHEN r.profile_version=2 AND r.effect_manifest::jsonb->>'nodeId'=NEW.node_id THEN 'external' ELSE 'compute' END;
  IF NEW.execution_class<>expected OR (TG_OP='UPDATE' AND NEW.execution_class<>OLD.execution_class) THEN
    RAISE EXCEPTION 'invalid persisted execution class' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER validate_execution_class BEFORE INSERT OR UPDATE ON nodeflow_durable.steps
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_effect_class();

-- A caught standalone staging error must not allow a v2 run without its position to commit.
CREATE FUNCTION nodeflow_durable.check_effect_position() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r nodeflow_durable.workflow_runs; p nodeflow_durable.effect_order_positions; m jsonb;
BEGIN
  SELECT * INTO STRICT r FROM nodeflow_durable.workflow_runs WHERE run_id=NEW.run_id;
  IF r.profile_version=2 THEN
    SELECT * INTO p FROM nodeflow_durable.effect_order_positions WHERE run_id=r.run_id;
    m := r.effect_manifest::jsonb;
    IF NOT coalesce(p.position_id IS NOT NULL AND p.workspace_id=r.workspace_id AND p.node_id=m->>'nodeId' AND
      p.provider=m->'order'->>'provider' AND p.resource_key=m->'order'->>'resourceKey' AND
      p.business_key=m->'order'->>'businessKey' AND p.resource_revision=(m->'order'->>'revision')::integer AND
      p.policy_version=m->'order'->>'policyVersion' AND p.namespace=m->'orderDeclaration'->>'namespace' AND p.effect_digest=r.effect_digest
      AND (SELECT count(*)=1 FROM nodeflow_durable.effect_order_positions WHERE run_id=r.run_id),false) THEN
      RAISE EXCEPTION 'missing or inconsistent effect position' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER complete_effect_admission AFTER INSERT ON nodeflow_durable.workflow_runs
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_effect_position();
CREATE CONSTRAINT TRIGGER matching_effect_position AFTER INSERT ON nodeflow_durable.effect_order_positions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_effect_position();

CREATE FUNCTION nodeflow_durable.check_order_operation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p nodeflow_durable.effect_order_positions;
BEGIN
  IF TG_OP='UPDATE' AND NEW.order_position_id IS DISTINCT FROM OLD.order_position_id THEN
    RAISE EXCEPTION 'immutable operation position' USING ERRCODE='23514';
  END IF;
  IF NEW.order_position_id IS NOT NULL THEN
    SELECT * INTO STRICT p FROM nodeflow_durable.effect_order_positions WHERE position_id=NEW.order_position_id;
    IF (NEW.workspace_id,NEW.provider,NEW.resource_key,NEW.resource_revision,NEW.business_key,NEW.policy_version)
      IS DISTINCT FROM (p.workspace_id,p.provider,p.resource_key,p.resource_revision,p.business_key,p.policy_version) THEN
      RAISE EXCEPTION 'operation binding differs from position' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER validate_operation_position BEFORE INSERT OR UPDATE ON nodeflow_durable.external_operations
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_order_operation();
CREATE FUNCTION nodeflow_durable.check_order_link() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s nodeflow_durable.steps; o nodeflow_durable.external_operations; p nodeflow_durable.effect_order_positions; version integer;
BEGIN
  SELECT * INTO STRICT s FROM nodeflow_durable.steps WHERE step_id=NEW.step_id;
  SELECT profile_version INTO version FROM nodeflow_durable.workflow_runs WHERE run_id=s.run_id;
  SELECT * INTO STRICT o FROM nodeflow_durable.external_operations WHERE operation_id=NEW.operation_id;
  IF o.order_position_id IS NULL THEN
    IF version<>1 OR s.execution_class<>'compute' THEN RAISE EXCEPTION 'legacy effect link on v2 run' USING ERRCODE='23514'; END IF;
  ELSE
    SELECT * INTO STRICT p FROM nodeflow_durable.effect_order_positions WHERE position_id=o.order_position_id;
    IF version<>2 OR s.execution_class<>'external' OR (s.run_id,s.node_id) IS DISTINCT FROM (p.run_id,p.node_id) OR
      EXISTS(SELECT 1 FROM nodeflow_durable.external_step_operations WHERE operation_id=o.operation_id AND step_id<>s.step_id) THEN
      RAISE EXCEPTION 'invalid v2 effect link' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER validate_operation_link BEFORE INSERT OR UPDATE ON nodeflow_durable.external_step_operations
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_order_link();

CREATE TABLE nodeflow_durable.external_prepermit_failures (
  step_id uuid PRIMARY KEY REFERENCES nodeflow_durable.steps,
  run_id uuid NOT NULL REFERENCES nodeflow_durable.workflow_runs, node_id text NOT NULL,
  worker_id text NOT NULL, epoch integer NOT NULL CHECK(epoch>0),
  input_fingerprint text NOT NULL CHECK(input_fingerprint ~ '^[0-9a-f]{64}$'),
  outcome_id uuid NOT NULL UNIQUE REFERENCES nodeflow_durable.step_outcomes,
  failure_code text NOT NULL CHECK(failure_code IN ('INPUT_CONFLICT','INVALID_EXTERNAL_OPERATION')),
  output_packet_id uuid CHECK(output_packet_id IS NULL),
  execution_digest text NOT NULL, adapter_digest text NOT NULL, effect_digest text NOT NULL
);
CREATE TABLE nodeflow_durable.external_finalizations (
  operation_id uuid PRIMARY KEY REFERENCES nodeflow_durable.external_operations,
  step_id uuid NOT NULL UNIQUE REFERENCES nodeflow_durable.steps,
  outcome_id uuid NOT NULL UNIQUE,
  result_fingerprint text NOT NULL CHECK(result_fingerprint ~ '^[0-9a-f]{64}$'),
  output_packet_id uuid, disposition text NOT NULL CHECK(disposition IN ('succeeded','mismatch')),
  CHECK ((disposition='succeeded')=(output_packet_id IS NOT NULL))
);
CREATE TABLE nodeflow_durable.cancellation_receipts (
  workspace_id text NOT NULL, run_id uuid NOT NULL REFERENCES nodeflow_durable.workflow_runs,
  command_key text NOT NULL, actor_id text NOT NULL, fingerprint text NOT NULL CHECK(fingerprint ~ '^[0-9a-f]{64}$'),
  result_json text NOT NULL, PRIMARY KEY(workspace_id,run_id,command_key)
);
ALTER TABLE nodeflow_durable.reconciliation_audit ADD COLUMN command_fingerprint text CHECK(command_fingerprint ~ '^[0-9a-f]{64}$'),
  ADD COLUMN result_json text;
CREATE FUNCTION nodeflow_durable.immutable_native_receipt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'retained immutable native receipt' USING ERRCODE='23514';
END $$;
CREATE TRIGGER immutable_prepermit_failure BEFORE UPDATE OR DELETE ON nodeflow_durable.external_prepermit_failures
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.immutable_native_receipt();
CREATE TRIGGER immutable_external_finalization BEFORE UPDATE OR DELETE ON nodeflow_durable.external_finalizations
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.immutable_native_receipt();
CREATE TRIGGER immutable_cancellation_receipt BEFORE UPDATE OR DELETE ON nodeflow_durable.cancellation_receipts
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.immutable_native_receipt();
ALTER TABLE nodeflow_durable.signal_inbox ADD COLUMN command_result_json text;
CREATE FUNCTION nodeflow_durable.keep_native_outcome() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='signal_inbox' AND OLD.command_result_json IS NOT NULL AND NEW.command_result_json IS DISTINCT FROM OLD.command_result_json THEN
    RAISE EXCEPTION 'immutable signal command outcome' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_signal_outcome BEFORE UPDATE ON nodeflow_durable.signal_inbox
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.keep_native_outcome();
CREATE TRIGGER retain_prepermit_failures BEFORE TRUNCATE ON nodeflow_durable.external_prepermit_failures
  FOR EACH STATEMENT EXECUTE FUNCTION nodeflow_durable.require_retained_evidence();
CREATE TRIGGER retain_external_finalizations BEFORE TRUNCATE ON nodeflow_durable.external_finalizations
  FOR EACH STATEMENT EXECUTE FUNCTION nodeflow_durable.require_retained_evidence();
CREATE TRIGGER retain_cancellation_receipts BEFORE TRUNCATE ON nodeflow_durable.cancellation_receipts
  FOR EACH STATEMENT EXECUTE FUNCTION nodeflow_durable.require_retained_evidence();
CREATE FUNCTION nodeflow_durable.check_native_receipt() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r nodeflow_durable.workflow_runs; s nodeflow_durable.steps; o nodeflow_durable.step_outcomes;
BEGIN
  IF TG_TABLE_NAME='external_prepermit_failures' THEN
    SELECT * INTO STRICT r FROM nodeflow_durable.workflow_runs WHERE run_id=NEW.run_id;
    SELECT * INTO STRICT s FROM nodeflow_durable.steps WHERE step_id=NEW.step_id;
    SELECT * INTO STRICT o FROM nodeflow_durable.step_outcomes WHERE outcome_id=NEW.outcome_id;
    IF r.profile_version<>2 OR r.status<>'failed' OR s.status<>'failed' OR s.execution_class<>'external' OR
      (s.run_id,s.node_id,s.epoch,s.lease_owner) IS DISTINCT FROM (NEW.run_id,NEW.node_id,NEW.epoch,NEW.worker_id) OR
      (r.execution_digest,r.adapter_digest,r.effect_digest) IS DISTINCT FROM (NEW.execution_digest,NEW.adapter_digest,NEW.effect_digest) OR
      (o.run_id,o.step_id,o.failure_code) IS DISTINCT FROM (NEW.run_id,NEW.step_id,NEW.failure_code) OR o.output_packet_id IS NOT NULL THEN
      RAISE EXCEPTION 'invalid prepermit receipt binding' USING ERRCODE='23514';
    END IF;
  ELSE
    SELECT * INTO STRICT r FROM nodeflow_durable.workflow_runs WHERE run_id=NEW.run_id;
    IF r.workspace_id<>NEW.workspace_id OR r.status<>'cancelled' OR NEW.result_json::jsonb<>'{"status":"cancelled"}'::jsonb THEN
      RAISE EXCEPTION 'invalid cancellation receipt binding' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER valid_prepermit_receipt AFTER INSERT ON nodeflow_durable.external_prepermit_failures
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_native_receipt();
CREATE CONSTRAINT TRIGGER valid_cancellation_receipt AFTER INSERT ON nodeflow_durable.cancellation_receipts
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.check_native_receipt();
CREATE FUNCTION nodeflow_durable.keep_native_audit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.command_fingerprint IS NOT NULL THEN RAISE EXCEPTION 'immutable native command audit' USING ERRCODE='23514'; END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_native_audit BEFORE UPDATE OR DELETE ON nodeflow_durable.reconciliation_audit
  FOR EACH ROW EXECUTE FUNCTION nodeflow_durable.keep_native_audit();
DROP INDEX nodeflow_durable.reconciliation_command_applied;
CREATE UNIQUE INDEX reconciliation_command_applied ON nodeflow_durable.reconciliation_audit(operation_id,command_key)
  WHERE decision IN ('SUCCEEDED','INCONCLUSIVE','MISMATCH');
