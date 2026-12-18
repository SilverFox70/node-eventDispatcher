import {identifier, object, refuse, hasControl} from './inputs.mjs';
import {roles} from './roles.mjs';

const integer = value => Number.isSafeInteger(value) && value >= 0;
const reference = value => typeof value === 'string' && value.length > 0 && value.length <= 2048 &&
  !hasControl(value) && !/[?@#=]/.test(value) && !value.split('/').includes('..') && !value.includes('://');

function origin(value) {
  if (typeof value !== 'string') refuse('SHAPE_INVALID');
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** Only fixed equipment metadata types can leave this boundary. */
export function scalar(value, type) {
  if (Array.isArray(type)) { if (!type.includes(value)) refuse('SHAPE_INVALID'); return value; }
  if (type === 'origin') return origin(value);
  if (type === 'ref') { if (typeof value !== 'string') refuse('SHAPE_INVALID'); return reference(value) ? {reference: value, followed: false} : null; }
  if (type === 'endpoint') {
    if (typeof value !== 'string') refuse('SHAPE_INVALID');
    return value.startsWith('unix:///') && reference(value.slice(7)) ? {reference: value, followed: false} : null;
  }
  if (type === 'authorization-recorded') { if (typeof value !== 'string') refuse('SHAPE_INVALID'); return value.trim().length > 0; }
  if (type === 'count') { if (!Array.isArray(value)) refuse('SHAPE_INVALID'); return value.length; }
  if (type === 'capabilities') {
    if (!Array.isArray(value) || value.length > 512 || !value.every(action => object(action) &&
      ['review', 'cancel', 'lookup', 'reconcile'].includes(action.kind))) refuse('SHAPE_INVALID');
    return [...new Set(value.map(action => action.kind))];
  }
  if (type === 'ints') {
    if (!Array.isArray(value) || value.length > 128 || !value.every(integer)) refuse('SHAPE_INVALID');
    return value;
  }
  const valid = {
    id: identifier(value), 'nullable-id': value === null || identifier(value),
    bool: typeof value === 'boolean', int: integer(value), 'nullable-int': value === null || integer(value),
    revision: integer(value) && value > 0, 'nullable-revision': value === null || (integer(value) && value > 0),
    port: integer(value) && value > 0 && value <= 65535,
    component: typeof value === 'string' && /^[A-Za-z0-9_.-]+@[1-9]\d*$/.test(value),
    digest: typeof value === 'string' && /^[a-f0-9]{64}$/.test(value),
    time: typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) && Number.isFinite(Date.parse(value)),
    'runtime-reached': value === false || value === true || value === 'unknown'
  };
  if (valid[type] !== true) refuse('SHAPE_INVALID');
  return value;
}

function at(value, field) {
  for (const key of field.split('.')) {
    if (value === null) return {status: 'not-applicable', value: null};
    if (!object(value) || !Object.hasOwn(value, key)) return {status: 'unavailable', value: null};
    value = value[key];
  }
  return {status: 'recorded', value};
}

function shape(value, schema) {
  if (!object(value)) refuse('ROLE_INCOMPATIBLE');
  for (const [field, expected] of Object.entries(schema.required ?? {})) {
    if (value[field] !== expected) refuse(field === 'version' ? 'VERSION_UNSUPPORTED' : 'ROLE_INCOMPATIBLE');
  }
  for (const field of schema.present ?? []) if (!Object.hasOwn(value, field)) refuse('ROLE_INCOMPATIBLE');
  for (const field of schema.objects ?? []) if (!object(value[field])) refuse('ROLE_INCOMPATIBLE');
}

function fields(value, schema, prefix = '') {
  let unavailable = [];
  if (schema.unavailable && value[schema.unavailable] !== undefined) {
    if (!Array.isArray(value[schema.unavailable]) || !value[schema.unavailable].every(item => typeof item === 'string')) refuse('SHAPE_INVALID');
    unavailable = value[schema.unavailable].map(field => (schema.unavailablePrefix ?? '') + field);
    // The producer's missing output list uses original packet paths, not display paths.
    if (schema.unavailablePrefix) unavailable = unavailable.map(field => field.replace('output.value.requestId', 'output.requestId').replace('output.value.revision', 'output.businessRevision'));
  }
  return Object.entries(schema.fields).map(([field, type]) => {
    const selected = at(value, field);
    if (unavailable.some(missing => field === missing || field.startsWith(missing + '.'))) selected.status = 'unavailable';
    if (selected.status !== 'recorded') return {field: prefix + field, status: selected.status, value: null};
    const projected = scalar(selected.value, type);
    const redacted = projected === null && ['ref', 'origin', 'endpoint'].includes(type);
    return {field: prefix + field, status: redacted ? 'redacted' : 'recorded', value: projected,
      representation: type === 'count' ? 'count' : type === 'authorization-recorded' ? 'presence' : 'value'};
  });
}

/** Select by declared role; embedded references and unknown fields are never traversed. */
export function project(input, value) {
  const schema = roles[input.role];
  let facts;
  if (schema.array) {
    if (!Array.isArray(value) || value.length > 512) refuse('ROLE_INCOMPATIBLE');
    facts = [{field: '$.length', value: value.length, status: 'recorded'}];
    for (const [index, item] of value.entries()) {
      shape(item, {present: schema.array.required});
      facts.push(...fields(item, schema.array, '[' + index + '].'));
    }
  } else {
    shape(value, schema);
    facts = fields(value, schema);
    for (const [field, itemSchema] of Object.entries(schema.arrays ?? {})) {
      if (!Array.isArray(value[field]) || value[field].length > 512) refuse('SHAPE_INVALID');
      for (const [index, item] of value[field].entries()) {
        shape(item, {present: itemSchema.required});
        facts.push(...fields(item, itemSchema, field + '[' + index + '].'));
      }
    }
  }
  return {id: input.id, role: input.role, case: input.case, subject: input.subject,
    group: input.group ?? null, source: input.file, status: 'summarized', facts};
}
