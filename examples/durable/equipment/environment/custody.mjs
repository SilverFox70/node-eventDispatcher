import { readFileSync, writeFileSync, realpathSync, renameSync, existsSync, lstatSync, appendFileSync } from 'node:fs';
import { dirname, resolve, isAbsolute, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const fail = code => { throw Error(code); };
export function manifestPath(value) {
  if (!value || !isAbsolute(value)) fail('EXPLICIT_MANIFEST_REQUIRED');
  const path = resolve(value);
  if (realpathSync(dirname(path)) !== dirname(path) || (existsSync(path) && lstatSync(path).isSymbolicLink())) fail('MANIFEST_PATH_REFUSED');
  return path;
}
export function save(m) {
  const next = m.manifest + '.next';
  writeFileSync(next, JSON.stringify(m, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  renameSync(next, m.manifest);
}
export function load(path) {
  if (!existsSync(path)) fail('MANIFEST_UNAVAILABLE');
  const m = JSON.parse(readFileSync(path, 'utf8'));
  if (m.format !== 'equipment-environment-v1' || m.manifest !== path || !/^[a-f0-9]{24}$/.test(m.id) ||
      m.name !== 'nd-t0-' + m.id || m.database !== 'equipment_' + m.id ||
      m.resources !== join(dirname(path), 'resources-' + m.id) || !Array.isArray(m.restores) || !Array.isArray(m.snapshots)) fail('MANIFEST_INVALID');
  if (realpathSync(m.resources) !== m.resources) fail('MANIFEST_INVALID');
  return m;
}
export function journal(m, event, detail = {}) {
  appendFileSync(join(m.resources, 'events.jsonl'), JSON.stringify({ at: new Date().toISOString(), event, ...detail }) + '\n', { mode: 0o600 });
}
export function docker(m, args, input) {
  journal(m, 'docker-intent', { args });
  const r = spawnSync('docker', args, { input, maxBuffer: 64 * 1024 * 1024, timeout: 60000 });
  journal(m, 'docker-result', { exit: r.status, error: r.error?.code ?? null });
  if (r.status !== 0) fail('DOCKER_COMMAND_FAILED');
  return r.stdout;
}
export function owned(m) {
  if (m.container !== null && !/^[a-f0-9]{64}$/.test(m.container ?? '')) fail('RESOURCE_ID_UNAVAILABLE');
  const info = JSON.parse(docker(m, ['inspect', m.container ?? m.name]))[0];
  if ((m.container !== null && info.Id !== m.container) || info.Name !== '/' + m.name ||
      info.Config.Labels?.['nodedispatcher.t0.owner'] !== m.id ||
      info.Config.Labels?.['nodedispatcher.t0.manifest'] !== m.manifest) fail('RESOURCE_NOT_OWNED');
  if (m.container === null) { m.container = info.Id; save(m); journal(m, 'recovered-reserved-container-id'); }
  return info;
}
export function pg(m, tool, args, input) {
  owned(m);
  return docker(m, ['exec', '-i', m.container, tool, '-U', 'postgres', ...args], input);
}
export function sql(m, database, statement) {
  if (database !== m.database && !m.restores.some(r => r.database === database)) fail('DATABASE_NOT_OWNED');
  return pg(m, 'psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-d', database, '-c', statement]).toString().trim();
}
