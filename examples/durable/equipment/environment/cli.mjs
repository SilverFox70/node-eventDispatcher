import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { hash, fail, manifestPath, save, load, journal, docker, owned, pg, sql } from './custody.mjs';

function fingerprint(m, database = m.database) {
  const tables = sql(m, database, "SELECT schemaname || '.' || tablename FROM pg_tables WHERE schemaname IN ('public','nodeflow_durable') ORDER BY 1").split('\n');
  const counts = tables.filter(Boolean).map(table => {
    if (!/^[a-z_][a-z_0-9]*\.[a-z_][a-z_0-9]*$/.test(table)) fail('BASELINE_TABLE_REFUSED');
    return [table, sql(m, database, 'SELECT count(*) FROM ' + table)];
  });
  return hash(JSON.stringify({ counts,
    columns: sql(m, database, "SELECT table_schema || '.' || table_name || '.' || column_name || ':' || data_type || ':' || is_nullable FROM information_schema.columns WHERE table_schema IN ('public','nodeflow_durable') ORDER BY 1"),
    version: sql(m, database, 'SELECT version FROM nodeflow_durable.schema_version'),
    probe: sql(m, database, 'SELECT value FROM public.t0_custody_probe ORDER BY value') }));
}
async function provider(m, stop = false) {
  const path = join(m.resources, 'provider.json');
  if (!existsSync(path)) fail('PROVIDER_RECEIPT_UNAVAILABLE');
  const p = JSON.parse(readFileSync(path, 'utf8'));
  if (p.owner !== m.id || !/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(p.url)) fail('PROVIDER_NOT_OWNED');
  const r = await fetch(p.url + '/health', { signal: AbortSignal.timeout(2000) });
  const health = await r.json();
  if (!r.ok || health.owner !== m.id || health.kind !== 't0-health-only') fail('PROVIDER_NOT_OWNED');
  if (stop) {
    journal(m, 'provider-stop-intent', { pid: p.pid, url: p.url });
    const stopped = await fetch(p.url + '/stop', { method: 'POST', headers: { 'x-owner': m.id }, signal: AbortSignal.timeout(2000) });
    if (!stopped.ok) fail('PROVIDER_STOP_FAILED');
    await stopped.json();
  }
  return { ...p, ...health };
}
async function setup(path) {
  if (existsSync(path)) fail('MANIFEST_EXISTS');
  const id = randomBytes(12).toString('hex');
  const m = { format: 'equipment-environment-v1', id, manifest: path, name: 'nd-t0-' + id,
    database: 'equipment_' + id, resources: join(dirname(path), 'resources-' + id),
    runtimeRoot: resolve(process.env.FBP_T0_RUNTIME_ROOT ?? fileURLToPath(new URL('../../../../', import.meta.url))),
    createdAt: new Date().toISOString(), state: 'reserved', container: null, snapshots: [], restores: [] };
  mkdirSync(m.resources, { mode: 0o700 });
  writeFileSync(path, JSON.stringify(m, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  journal(m, 'reserved-before-resources');
  const metadata = JSON.parse(readFileSync(join(m.runtimeRoot, 'packages/durable/package.json')));
  if (metadata.version !== '1.0.0-next.1') fail('BASELINE_VERSION_REFUSED');
  m.inputs = { lock: hash(readFileSync(join(m.runtimeRoot, 'package-lock.json'))),
    durable: hash(readFileSync(join(m.runtimeRoot, 'packages/durable/dist/postgres/index.js'))) };
  save(m);
  // Cached image only; never pull, remove, or reuse an existing container.
  const image = JSON.parse(docker(m, ['image', 'inspect', 'postgres:18']))[0].Id;
  m.image = image; save(m);
  m.container = docker(m, ['create', '--name', m.name, '--label', 'nodedispatcher.t0.owner=' + id,
    '--label', 'nodedispatcher.t0.manifest=' + path, '-e', 'POSTGRES_HOST_AUTH_METHOD=trust',
    '-p', '127.0.0.1::5432', image]).toString().trim(); save(m);
  owned(m); docker(m, ['start', m.container]);
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { pg(m, 'pg_isready', ['-h', '127.0.0.1', '-d', 'postgres']); ready = true; break; } catch { await delay(250); }
  }
  if (!ready) fail('POSTGRES_NOT_READY');
  const info = owned(m), port = info.NetworkSettings.Ports['5432/tcp'][0];
  if (port.HostIp !== '127.0.0.1') fail('NON_LOOPBACK_PORT');
  m.port = Number(port.HostPort); save(m);
  pg(m, 'createdb', [m.database]);
  const { openPostgresStore } = await import(pathToFileURL(join(m.runtimeRoot, 'packages/durable/dist/postgres/index.js')));
  const store = openPostgresStore('postgresql://postgres@127.0.0.1:' + m.port + '/' + m.database);
  try { await store.migrate(); } finally { await store.close(); }
  if (sql(m, m.database, 'SELECT version FROM nodeflow_durable.schema_version') !== '12') fail('SCHEMA_NOT_12');
  sql(m, m.database, "CREATE TABLE public.t0_custody_probe(value text PRIMARY KEY); INSERT INTO public.t0_custody_probe VALUES ('owned-schema12-' || current_database())");
  m.fingerprint = fingerprint(m); save(m);
  m.providerStarting = true; save(m);
  const out = openSync(join(m.resources, 'provider.log'), 'wx', 0o600);
  const child = spawn(process.execPath, [fileURLToPath(new URL('./provider.mjs', import.meta.url)), path],
    { detached: true, stdio: ['ignore', out, out] }); child.unref(); closeSync(out);
  journal(m, 'provider-spawned', { pid: child.pid });
  for (let attempt = 0; attempt < 60 && !existsSync(join(m.resources, 'provider.json')); attempt++) await delay(50);
  m.provider = await provider(m); m.state = 'ready'; save(m); journal(m, 'setup-complete');
  return { state: m.state, database: m.database, port: m.port, provider: m.provider, manifest: path };
}
async function action(command, path) {
  if (command === 'setup') return setup(path);
  const m = load(path); owned(m);
  if (command === 'status') return { state: m.state, running: owned(m).State.Running,
    database: m.database, port: m.port, provider: m.state === 'stopped' ? null : await provider(m),
    snapshots: m.snapshots, restores: m.restores };
  if (command === 'stop') {
    if (m.state !== 'stopped') {
      if (m.providerStarting) await provider(m, true);
      docker(m, ['stop', '--time', '10', m.container]);
    }
    m.state = 'stopped'; save(m); journal(m, 'stopped-retained'); return { state: m.state, retained: true };
  }
  if (m.state !== 'ready') fail('ENVIRONMENT_NOT_READY');
  if (command === 'snapshot') {
    const file = join(m.resources, 'snapshot-' + randomBytes(8).toString('hex') + '.dump');
    journal(m, 'snapshot-reserved', { file });
    const bytes = pg(m, 'pg_dump', ['-Fc', '--no-owner', '--no-privileges', '-d', m.database]);
    writeFileSync(file, bytes, { flag: 'wx', mode: 0o600 });
    pg(m, 'pg_restore', ['--list'], bytes);
    const record = { file, sha256: hash(bytes), fingerprint: fingerprint(m) };
    m.snapshots.push(record); save(m); journal(m, 'snapshot-verified', record); return record;
  }
  const snapshot = m.snapshots.at(-1);
  if (!snapshot || dirname(snapshot.file) !== m.resources || !/^snapshot-[a-f0-9]{16}\.dump$/.test(snapshot.file.split('/').at(-1))) fail('BACKUP_UNAVAILABLE');
  const bytes = readFileSync(snapshot.file);
  if (hash(bytes) !== snapshot.sha256) fail('BACKUP_DIGEST_MISMATCH');
  pg(m, 'pg_restore', ['--list'], bytes);
  const database = m.database + '_r_' + randomBytes(4).toString('hex');
  const record = { database, snapshot: snapshot.sha256, state: 'reserved' };
  m.restores.push(record); save(m); journal(m, 'restore-reserved', record);
  pg(m, 'createdb', [database]);
  pg(m, 'pg_restore', ['--exit-on-error', '--single-transaction', '--no-owner', '--no-privileges', '-d', database], bytes);
  const restored = fingerprint(m, database);
  if (restored !== snapshot.fingerprint) fail('RESTORE_CONTENT_MISMATCH');
  record.state = 'verified'; save(m); journal(m, 'restore-verified', record); return record;
}
async function main() {
  const [command, flag, value, ...extra] = process.argv.slice(2);
  if (!['setup', 'status', 'stop', 'snapshot', 'restore'].includes(command)) fail('COMMAND_REFUSED');
  if (flag !== '--manifest' || extra.length) fail('EXPLICIT_MANIFEST_REQUIRED');
  const path = manifestPath(value);
  const lock = path + '.lock';
  let fd;
  try { fd = openSync(lock, 'wx', 0o600); console.log(JSON.stringify(await action(command, path))); }
  finally { if (fd !== undefined) { closeSync(fd); unlinkSync(lock); } }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
