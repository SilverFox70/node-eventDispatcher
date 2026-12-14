import { readView,readNode } from './projection.mjs';
import { executeCommand,commandStatus } from './commands.mjs';
import { review } from './review.mjs';
import fs from 'node:fs/promises';
import { startStepWorker, startExternalWorker } from 'event-driven-design-durable';
import { openPostgresStore } from 'event-driven-design-durable/postgres';
import pg from 'pg';
import { validateAdoption } from '../adoption/loader.mjs';
import { prepareRuntime } from '../registry/server.mjs';
import { admit, fail } from './admission.mjs';
import { confirmResult, scanConfirmations } from './confirmation.mjs';
import { canonical } from '../adoption/issues.mjs';
export async function openHost({ connectionString, bundle, service }) {
    const result = await validateAdoption(bundle, {
        write: false
    });
    if (!result.ok)
        fail('VERSION_UNAVAILABLE');
    const runtime = await prepareRuntime(result.snapshot, service);
    const store = openPostgresStore(connectionString), profiles = new Map([[canonical(runtime.profile.pin), runtime]]), workers = new Set();
    let current = runtime;
    async function resolveSaved(scope) {
        const saved = await store.withDurableTransaction(scope.workspaceId, async (tx) => (await tx.query('SELECT pin,bundle,semantic_digest FROM equipment.admissions WHERE workspace_id=$1 AND run_id=$2', [scope.workspaceId, scope.runId])).rows[0]);
        if (!saved)
            fail('NOT_FOUND');
        // An exact old binding must be retained explicitly. Never load current files for an old run.
        const exact = profiles.get(canonical(saved.pin));
        if (!exact || canonical(exact.snapshot) !== canonical(saved.bundle) || exact.semanticBundleDigest !== saved.semantic_digest)
            fail('VERSION_UNAVAILABLE');
        return exact;
    }
    const exactBinding = saved => { const exact = profiles.get(canonical(saved.pin)); return exact && canonical(exact.snapshot)===canonical(saved.bundle) && exact.semanticBundleDigest===saved.semantic_digest ? exact : null; };
    const host = {
        exactBinding, resolveSaved,
        readView: (actor,target,options) => readView(host,actor,target,options),
        readNode: (actor,target,nodeId) => readNode(host,actor,target,nodeId),
        command: (actor,target,command) => executeCommand(host,actor,target,command),
        commandStatus: (actor,target,key) => commandStatus(host,actor,target,key),
        review: (actor, scope, command) => review(store, resolveSaved, actor, scope, command),
        store, current: () => current,
        admit: (actor, command) => admit(host, actor, command),
        confirmResult: (actor, scope, packetId) => confirmResult(host, actor, scope, packetId),
        scanConfirmations: (actor, limit) => scanConfirmations(host, actor, limit),
        async activate(snapshot) { const next = await prepareRuntime(snapshot, service); profiles.set(canonical(next.profile.pin), next); current = next; return next.profile.pin; },
        async start(scope) {
            const exact = await resolveSaved(scope);
            await store.initializeSteps(scope, exact.profile);
            const options = {
                scope, store, profile: exact.profile, timeoutMs: 5000, leaseMs: 30000, heartbeatMs: 10000, pollMs: 50, concurrency: 4
            };
            const pure = startStepWorker({
                ...options, workerId: 'equipment-pure'
            }), external = startExternalWorker({
                ...options, workerId: 'equipment-external'
            });
            const stop = async () => { await Promise.all([pure.stop(), external.stop()]); workers.delete(stop); };
            workers.add(stop);
            return {
                stop
            };
        },
        async close() { await Promise.all([...workers].map(stop => stop())); await store.close(); },
    };
    return host;
}
/** Explicit setup only, outside admission. It never creates requests or grants a principal. */
export async function installEquipment(connectionString) {
    const store = openPostgresStore(connectionString);
    try {
        await store.migrate();
    }
    finally {
        await store.close();
    }
    const pool = new pg.Pool({
        connectionString
    });
    try {
        await pool.query(await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
    }
    finally {
        await pool.end();
    }
}
