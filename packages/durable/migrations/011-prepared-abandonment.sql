ALTER TABLE nodeflow_durable.external_operations
  DROP CONSTRAINT external_operations_state_check,
  DROP CONSTRAINT external_operations_check,
  ADD CONSTRAINT external_operations_state_check
    CHECK (state IN ('prepared', 'abandoned', 'invocation-intent', 'uncertain', 'succeeded')),
  ADD CONSTRAINT external_operations_intent_check
    CHECK ((state IN ('prepared', 'abandoned')) = (intent_step_id IS NULL)),
  ADD CONSTRAINT external_operations_abandoned_check
    CHECK (state <> 'abandoned' OR (intent_epoch IS NULL AND intent_worker IS NULL AND intent_at IS NULL));

-- Upgrade reservations left behind by earlier cancellations. Keep shared work
-- available while any linked run can still invoke it.
WITH linked_runs AS (
  SELECT link.operation_id, bool_or(r.status = 'cancelled') AS cancelled,
    bool_or(r.status = 'queued') AS queued
  FROM nodeflow_durable.external_step_operations link
  JOIN nodeflow_durable.steps s USING (step_id)
  JOIN nodeflow_durable.workflow_runs r USING (run_id)
  GROUP BY link.operation_id
)
UPDATE nodeflow_durable.external_operations o
SET state = 'abandoned', resolution_revision = o.resolution_revision + 1
FROM linked_runs
WHERE o.operation_id = linked_runs.operation_id AND o.state = 'prepared'
  AND linked_runs.cancelled AND NOT linked_runs.queued;
