ALTER TABLE nodeflow_durable.external_operations
  DROP CONSTRAINT external_operations_state_check,
  ADD CONSTRAINT external_operations_state_check
    CHECK (state IN ('prepared', 'abandoned', 'invocation-intent', 'uncertain', 'succeeded', 'mismatch'));
