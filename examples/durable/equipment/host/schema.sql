CREATE SCHEMA IF NOT EXISTS equipment;
CREATE TABLE IF NOT EXISTS equipment.requests (
  workspace_id text NOT NULL, request_id text NOT NULL, requester_id text NOT NULL,
  revision integer NOT NULL CHECK (revision BETWEEN 1 AND 2147483647),
  confirmed_revision integer CHECK (confirmed_revision BETWEEN 1 AND revision),
  PRIMARY KEY (workspace_id,request_id)
);
CREATE TABLE IF NOT EXISTS equipment.admissions (
  workspace_id text NOT NULL, job_id text NOT NULL, request_id text NOT NULL,
  revision integer NOT NULL, run_id uuid NOT NULL UNIQUE, fingerprint text NOT NULL,
  command jsonb NOT NULL, root jsonb NOT NULL, pin jsonb NOT NULL,
  bundle jsonb NOT NULL, semantic_digest text NOT NULL, response jsonb NOT NULL,
  source_manifest jsonb NOT NULL CHECK(jsonb_typeof(source_manifest)='object'),
  PRIMARY KEY (workspace_id,job_id), UNIQUE(workspace_id,request_id,revision),
  FOREIGN KEY (workspace_id,request_id) REFERENCES equipment.requests
);
CREATE TABLE IF NOT EXISTS equipment.result_receipts (
  workspace_id text NOT NULL, run_id uuid NOT NULL, result_packet_id uuid NOT NULL,
  response jsonb NOT NULL, PRIMARY KEY (workspace_id,run_id,result_packet_id),
  FOREIGN KEY (run_id) REFERENCES equipment.admissions(run_id)
);
CREATE TABLE IF NOT EXISTS equipment.command_receipts (
  workspace_id text NOT NULL, run_id uuid NOT NULL REFERENCES equipment.admissions(run_id), command_key text NOT NULL,
  request_id text NOT NULL, actor_id text NOT NULL, fingerprint text NOT NULL CHECK(fingerprint ~ '^[a-f0-9]{64}$'),
  command_json jsonb NOT NULL, state text NOT NULL CHECK(state IN ('pending','completed','refused')), result_json jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(workspace_id,run_id,command_key), CHECK((state='pending')=(result_json IS NULL)),
  FOREIGN KEY(workspace_id,request_id) REFERENCES equipment.requests
);
CREATE TABLE IF NOT EXISTS equipment.observations (
  workspace_id text NOT NULL, run_id uuid NOT NULL REFERENCES equipment.admissions(run_id), observation_id uuid PRIMARY KEY,
  operation_id uuid NOT NULL, kind text NOT NULL CHECK(kind IN ('succeeded','mismatch','inconclusive')), observed_at timestamptz NOT NULL
);
CREATE OR REPLACE FUNCTION equipment.keep_command_receipt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'retained command receipt' USING ERRCODE='23514'; END IF;
  IF (to_jsonb(NEW)-'state'-'result_json') IS DISTINCT FROM (to_jsonb(OLD)-'state'-'result_json')
     OR (OLD.state<>'pending' AND NEW IS DISTINCT FROM OLD) THEN
    RAISE EXCEPTION 'immutable command receipt' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='retained_equipment_command' AND tgrelid='equipment.command_receipts'::regclass) THEN
    CREATE TRIGGER retained_equipment_command BEFORE UPDATE OR DELETE ON equipment.command_receipts
      FOR EACH ROW EXECUTE FUNCTION equipment.keep_command_receipt();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION equipment.keep_saved_definition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.source_manifest IS DISTINCT FROM OLD.source_manifest THEN
    RAISE EXCEPTION 'immutable saved definition' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='retained_equipment_definition' AND tgrelid='equipment.admissions'::regclass) THEN
    CREATE TRIGGER retained_equipment_definition BEFORE UPDATE ON equipment.admissions
      FOR EACH ROW EXECUTE FUNCTION equipment.keep_saved_definition();
  END IF;
END $$;
