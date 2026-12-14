import '../registry/installation.mjs';
import { createHash } from 'node:crypto';
import { canonicalJson } from 'event-driven-design/model';
export const canonical = value => canonicalJson(value, 8 * 1024 * 1024);
export const hash = value => createHash('sha256').update(value).digest('hex');
export const digest = value => hash(canonical(value));
export class AdoptionIssue extends Error {
    constructor(code, file = '', jsonPath = '$') { super(code); this.code = code; this.file = file; this.jsonPath = jsonPath; }
}
export const refuse = (code, file, path) => { throw new AdoptionIssue(code, file, path); };
export function requireValue(condition, code, file, path) { if (!condition)
    refuse(code, file, path); }
export function parse(schema, value, file) {
    const result = schema.safeParse(value);
    if (!result.success) {
        const issue = result.error.issues[0];
        refuse(issue.code === 'unrecognized_keys' ? 'UNKNOWN_FIELD' : 'INVALID_BUNDLE', file, '$.' + issue.path.join('.'));
    }
    return result.data;
}
export const detached = value => JSON.parse(canonical(value));
export function freeze(value) {
    if (value && typeof value === 'object') {
        for (const item of Object.values(value))
            freeze(item);
        Object.freeze(value);
    }
    return value;
}
