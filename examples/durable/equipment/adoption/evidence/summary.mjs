import {reader, inventoryShape, inputIssue, limits, refuse} from './inputs.mjs';
import {roles} from './roles.mjs';
import {project, scalar} from './projection.mjs';
import {relationships} from './relations.mjs';

const limitations = Object.freeze([
  'Retained claims only; no current service state, permission or safe-resend conclusion.',
  'Snapshots are independent. Command target, operation and business revisions are distinct.',
  'Runtime counts/checks are copied-script assertions, not a complete provider trace.',
  'Lookup is not reconciliation; reconciliation is not business confirmation.',
  'Custody/list/hash/manifest outcomes are recorded, not reverified; restore rehearsal requires its own evidence.',
  'Embedded references are not followed. Old missing receipts are not reconstructed.'
]);

function identity(input) {
  return {id: input.id, role: input.role, case: input.case, subject: input.subject,
    group: input.group ?? null, source: input.file};
}

/** Purely offline file reads from explicitly caller-approved roots; output never mutates evidence. */
export function summarizeEvidence({roots, inventory: inventoryFile}) {
  const result = {format: 'nodeflow.equipment-evidence-summary', version: 1,
    exit: 0, evidenceStatus: 'recorded-claims-only', artifacts: [], issues: [], limitations,
    verification: {currentServiceState: 'not-reverified-now', backupPayloads: 'not-reverified-now',
      restoreRehearsal: 'not-evidenced'}};
  const error = (caught, input = null) => {
    const problem = inputIssue(caught);
    result.exit = Math.max(result.exit, problem.exit);
    result.issues.push({code: problem.code, input});
    return problem;
  };
  let inventory, read;
  try {
    read = reader(roots);
    inventory = inventoryShape(read(inventoryFile, limits.inventoryBytes), roles);
    // Expected values are constraints on scalar metadata, never new selectors.
    for (const item of inventory.inputs) {
      for (const [field, value] of Object.entries(item.expected ?? {})) {
        const type = roles[item.role].fields[field];
        if (['ref', 'endpoint', 'origin', 'count', 'ints', 'capabilities', 'authorization-recorded'].includes(type)) refuse('EXPECTED_FIELDS_INVALID');
        scalar(value, type);
      }
    }
  } catch (caught) {
    error(caught);
    result.evidenceStatus = 'partial';
    return result;
  }
  for (const input of inventory.inputs) {
    if (input.file === null) {
      result.artifacts.push({...identity(input), status: 'not-supplied', facts: []});
      result.issues.push({code: 'NOT_SUPPLIED', input: input.id});
      continue;
    }
    try {
      const artifact = project(input, read(input.file));
      result.artifacts.push(artifact);
      if (artifact.facts.some(item => item.field === 'nativeRestoreRehearsal' && item.status === 'recorded')) result.verification.restoreRehearsal = 'recorded-claims-present';
      for (const item of artifact.facts) {
        if (item.status === 'unavailable' || item.status === 'redacted') result.issues.push({
          code: item.status === 'redacted' ? 'FIELD_REDACTED' : 'FIELD_UNAVAILABLE', input: input.id, field: item.field
        });
      }
      for (const [field, expected] of Object.entries(input.expected ?? {})) {
        const found = artifact.facts.find(item => item.field === field && item.status === 'recorded');
        if (!found || found.value !== expected) result.issues.push({
          code: field.endsWith('readVersion') || field.endsWith('domainReadVersion') ? 'STALE_SNAPSHOT' : 'EXPECTED_FIELD_MISMATCH', input: input.id, field
        });
      }
      if (input.role === 'confirmation-failure' && artifact.facts.some(item => item.field === 'acknowledgment' && item.value === 'unknown')) result.issues.push({code: 'ACKNOWLEDGMENT_UNKNOWN', input: input.id});
      if (input.role === 'confirmation-failure') {
        const stage = artifact.facts.find(item => item.field === 'stage').value;
        const expected = ['before-observation', 'intent-storage'].includes(stage) ? 'not-invoked' :
          stage === 'after-observation' ? 'retained' : 'unknown';
        if (artifact.facts.find(item => item.field === 'acknowledgment').value !== expected) result.issues.push({code: 'CONTRADICTORY_EVIDENCE', input: input.id});
      }
      if (input.role === 'preflight-result') {
        const ok = artifact.facts.find(item => item.field === 'ok').value;
        const exit = artifact.facts.find(item => item.field === 'exit').value;
        if (ok !== (exit === 0)) result.issues.push({code: 'CONTRADICTORY_EVIDENCE', input: input.id});
      }
      if (input.role.startsWith('logical-') && artifact.facts[0].value === 0) result.issues.push({code: 'BACKUP_RECORDS_EMPTY', input: input.id});
    } catch (caught) {
      const problem = error(caught, input.id);
      const status = problem.exit === 2 ? 'unavailable' :
        ['JSON_INVALID', 'JSON_DUPLICATE_KEY', 'JSON_DEPTH_REFUSED', 'SHAPE_INVALID'].includes(problem.code) ? 'malformed' :
          ['ROLE_INCOMPATIBLE', 'VERSION_UNSUPPORTED'].includes(problem.code) ? 'incompatible' : 'refused';
      result.artifacts.push({...identity(input), source: null, status, facts: []});
    }
  }
  result.issues.push(...relationships(inventory.links ?? [], result.artifacts));
  if (result.issues.length) result.evidenceStatus = 'partial';
  return result;
}
