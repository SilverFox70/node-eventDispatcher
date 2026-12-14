import { readRecord } from '../../packet/data.js';
import { FlowError } from '../../errors.js';

/** Metadata for a distinct definition of an existing routing operator. */
export type OperatorIdentity = Readonly<{ id: string; version: number }>;

/** Capture data only; defineComponent owns id/version value validation. */
export function operatorIdentity(value: OperatorIdentity | undefined, defaultId: string): OperatorIdentity {
  if (value === undefined) return { id: defaultId, version: 1 };
  const fields = readRecord(value, 'INVALID_ARGUMENT');
  if (Object.keys(fields).length !== 2 || !Object.hasOwn(fields, 'id') || !Object.hasOwn(fields, 'version')) {
    throw new FlowError('INVALID_ARGUMENT');
  }
  return { id: fields.id as string, version: fields.version as number };
}
