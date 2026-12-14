import type { Json } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';
import type { EffectOrderDeclaration, OrderPath, OrderSelection } from './index.js';

export const identifier = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(v);
export const digest = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const forbidden = new Set(['__proto__', 'prototype', 'constructor']);
export function requireEligible(value: unknown): asserts value {
  if (!value) throw Error('PROFILE_INELIGIBLE');
}
export function record(value: unknown): Record<string, unknown> {
  requireEligible(value !== null && typeof value === 'object' && !Array.isArray(value));
  return value as Record<string, unknown>;
}
export function exact(value: unknown, keys: readonly string[]): Record<string, unknown> {
  const row = record(value);
  requireEligible(Object.keys(row).length === keys.length && keys.every(k => Object.hasOwn(row, k)));
  return row;
}
function path(value: unknown): asserts value is OrderPath {
  requireEligible(Array.isArray(value) && value.length >= 1 && value.length <= 8 && value.every(segment =>
    typeof segment === 'string' && segment.length >= 1 && segment.length <= 128 && !forbidden.has(segment)));
}
function selection(value: unknown): string[] {
  const row = exact(value, ['workspace', 'resource', 'revision']);
  path(row.workspace); path(row.revision);
  const resources = Object.entries(record(row.resource));
  requireEligible(resources.length >= 1 && resources.length <= 32);
  for (const [name, selected] of resources) {
    requireEligible(/^[a-z][A-Za-z0-9]{0,63}$/.test(name) && !forbidden.has(name)); path(selected);
  }
  return resources.map(([name]) => name).sort();
}
export function checkOrder(value: unknown): asserts value is EffectOrderDeclaration {
  const row = exact(value, ['format', 'version', 'namespace', 'root', 'effect', 'releasePolicy']);
  requireEligible(row.format === 'nodeflow.effect-order' && row.version === 1 && identifier(row.namespace) &&
    row.releasePolicy === 'never-permitted-or-validated-v1');
  requireEligible(canonicalJson(selection(row.root)) === canonicalJson(selection(row.effect)));
}
/** Select only required object properties; a passive schema is not a runtime value check. */
function selectedSchema(schema: unknown, segments: OrderPath): Record<string, unknown> {
  let current = record(schema);
  for (const segment of segments) {
    requireEligible(current.type === 'object' && Array.isArray(current.required) && current.required.includes(segment));
    const properties = record(current.properties);
    requireEligible(Object.hasOwn(properties, segment));
    current = record(properties[segment]);
  }
  return current;
}
export function checkSelectionSchema(schema: Json, selected: OrderSelection): void {
  for (const segments of [selected.workspace, ...Object.values(selected.resource)]) {
    requireEligible(selectedSchema(schema, segments).type === 'string');
  }
  requireEligible(selectedSchema(schema, selected.revision).type === 'integer');
}
/** Select own object properties only. Packet values are already detached JSON. */
export function selectedValue(value: unknown, segments: OrderPath): unknown {
  let current = value;
  for (const segment of segments) {
    const row = record(current);
    requireEligible(Object.hasOwn(row, segment));
    current = row[segment];
  }
  return current;
}
