# Equipment T0 environment

This is local setup tooling, not the equipment application. It provisions a **new** cached PostgreSQL 18 container on a dynamically assigned loopback port, migrates a fresh database through schema 12 using the existing durable package, and starts a health-only loopback service. No business graph, admission handler, worker, provider effect or UI is implemented.

Use pinned Node/npm from the repository. Docker must be available; `postgres:18` must already be cached. No image pull or global configuration change occurs. The setup manifest and resource directory are private local receipts; keep them and all snapshots. The trust-authenticated database is a disposable loopback fixture only.

Build the unchanged packages in an isolated copy first. Set `FBP_T0_RUNTIME_ROOT` to its absolute root when invoking setup; otherwise the current checkout is used. It must have current `dist` artifacts and a normally installed/resolvable `event-driven-design` package for the optional durable imports. Do not launch concurrent build/test runners against the same copy.

```sh
FBP_T0_RUNTIME_ROOT=/absolute/isolated-copy node examples/durable/equipment/environment/cli.mjs setup --manifest /absolute/new-directory/manifest.json
node examples/durable/equipment/environment/cli.mjs status --manifest /absolute/new-directory/manifest.json
node examples/durable/equipment/environment/cli.mjs snapshot --manifest /absolute/new-directory/manifest.json
node examples/durable/equipment/environment/cli.mjs restore --manifest /absolute/new-directory/manifest.json
node examples/durable/equipment/environment/cli.mjs stop --manifest /absolute/new-directory/manifest.json
```

Create the manifest parent directory first; use its canonical absolute path, without symlink aliases. Setup refuses an existing manifest. Every command requires that manifest; unknown commands, including cleanup, are refused. A command lock prevents overlapping lifecycle operations. Do not remove a lock after an interrupted command until its owner has been inspected.

Setup reserves its receipt and append-only event journal before service creation. Container name, immutable image ID, ownership/manifest labels, container ID, database, port, source/lock identity and provider PID/URL are recorded. Later actions inspect the exact container and labels before acting. A reserved name can recover a container ID after an interrupted create only when those labels match. Existing or unrelated Docker/Supabase resources are never adopted, stopped or deleted. The provider is stopped through its own identity-checked endpoint; no PID signal is sent to a possibly reused PID.

Snapshot writes a new custom-format pg_dump file, verifies it with native pg_restore --list, and records SHA256 plus a content fingerprint. Restore verifies those bytes before creating a fresh, reserved database; native pg_restore uses one transaction and exit-on-error. Acceptance compares schema version, table/column inventory, row counts and the custody probe. This proves the empty durable baseline plus its fixture marker; it is not application data/recovery acceptance or a universal semantic equivalence checker.

Stop retains containers, volumes, databases, manifests, logs and dumps. It does not delete anything. A stopped fixture has no implicit restart; create a new manifest for another baseline setup. Partial setup receipts remain authoritative: status may report a missing provider, and stop can retain a database-only setup that failed before provider launch. If provider launch was reserved but its receipt is missing, stop refuses to guess process ownership; inspect the recorded resource journal. No destructive cleanup command is provided.

Offline custody refusal checks (no Docker mutation):

```sh
node --test test/next/equipment-fixture.cjs
```

Live fixture proof and baseline command exits belong to [the T0 journal](../../../../docs/cursor_plans/AD1-DECIDE-T0-execution.md). Future T1–T8 work must be separately authorized. Do not apply schema 13 or start an equipment worker as part of T0.

T2 note (December 7, 2026): current durable source now migrates through schema13. This historical T0 setup still deliberately requires schema12 and will refuse the current migrator. For a new schema12 baseline, use the preserved T1 runtime via `FBP_T0_RUNTIME_ROOT`, then upgrade only newly created disposable copies under explicit task authorization. See [T2 migration/custody evidence](../../../../docs/cursor_plans/AD1-DECIDE-T2-execution.md). Do not repurpose an earlier evidence fixture.

T7 documentation note (December 13, 2026): the [current equipment walkthrough](../adoption/WALKTHROUGH.md) instead receives a newly provisioned empty owned database and explicitly installs schema13 through the existing host setup API. It does not use this CLI as an application launcher. In a source checkout, `npm run verify:t6` builds its exact declared Git schema12 baseline in a new isolated copy and retains its resources; `docs/cursor_plans/AD1-DECIDE-T6-review-fixes.md` owns that source-only verification history. That aggregate is verification, not permission to reuse its evidence database for adoption. Historical journal links above are source-checkout references, not files in the tarball. No change to this CLI's schema12 contract is implied.
