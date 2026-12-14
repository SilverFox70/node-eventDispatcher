# Run the packaged framework inside Next.js

S17 supplies a small App Router application under fixtures/next-consumer. It installs an actual event-driven-design tarball, not checkout source aliases. The core library gains no Next, React, server-only or browser-test dependency. This fixture pins Next16.4.6, React/ReactDOM19.3.1 and Node26.13.0/npm11.20.0; it does not claim compatibility with every historical Next release.

From the repository root:

```sh
npm ci
npm run demo:next
```

The command builds/packs the library, copies the fixture into a unique temporary application, installs its locked dependencies, builds a production Next server and prints **http://localhost:54545**. Open that URL, submit a number and see the server result.2 becomes4. Ctrl+C stops the child server. This does not deploy anything or change your global Node/browser configuration. The first setup needs network access for dependencies. The default flows use local fixtures. The live Pokémon demo calls the public API when explicitly started.

For automated acceptance:

```sh
npm run check
npm run test:next
```

The latter requires `FBP_POSTGRES_TEST_URL` for the durable inspector tests and installs task-scoped Chromium. It proves a server-only import fails the client build, runs HTTP/browser tests against production builds and checks source-mapped server/browser coverage. Evidence and the exact tarball manifest/integrity remain in the printed temporary directory. Tests use localhost only; dependency/browser installation is preparation. Linux CI prepares browser system libraries as needed.

## Server owns execution

lib/registry.ts and provider.ts import server-only. A fixed double@1 node receives one finite number, runs through public runNode and returns its doubled output. No transpilePackages setting, handler serialization, uploaded code or client-selected registry is involved. The request signal and a1000ms flow deadline bound this demonstration; that test budget is not production latency advice.

POST /api/demo accepts exactly {value:number}. Malformed JSON, missing/extra fields and wrong/nonfinite values return400 INVALID_INPUT before the handler runs. Success returns200 {status:'completed',value:4}; timeout returns504 TIMEOUT and unexpected node failure500 FLOW_FAILED. A disconnected request cancels its run;499 CANCELLED can be returned if its connection is still writable. There are no automatic retries, route-global runs, durable result maps or provider calls.

Every reply has x-flow-request-id (server UUID), x-graph-revision demo@1 and no-store. Started runs also have x-flow-run-id. Runtime schema failures may add validation: the library's existing bounded ValidationReport, with component/node/port/direction/contract/representation/code/path attribution. Rejected values, stacks and provider messages are absent. Request-shape refusal has no invented runtime report or run ID. The UI echoes the backend verdict; /model validates descriptor/wiring metadata rather than application payload schemas.

Server-owned environment modes let acceptance tests exercise a local throwing provider or a cooperative wait. Request JSON cannot select them. Metadata-only effect/reply/terminal log markers synchronize exact call-count and cancellation assertions; they contain synthetic request IDs/status, not input values. No business state lives in those logs.

## Client receives metadata and current results

The client imports only event-driven-design/model plus its own response coordinator. The root page displays the form and result/error details and links to the separate graphical inspector. Invalid descriptors disable running. A new submission aborts the old request, and a sequence guard ignores late responses even if transport cancellation is ignored. Leaving the demo cancels active work.

The source-mapped production client assets and initial HTML are scanned for a server-only canary and Node/runtime/test imports. A deliberate asset mutation must be rejected, then restored. A tampered public catalog can claim a string is acceptable; the actual server still rejects it using its numeric contract before effects. Catalog JSON is not execution authority.

## Verification and boundaries

Existing core CI tests the library on Linux/macOS/Windows. A separate Ubuntu24.04 Next job builds and runs this pinned production consumer, including Chromium. These are automatic checks after code changes, not three deployments or application background workers. Hosted results are distinct from local results.

V8 data from the actual production server, browser and controlled request-coordinator tests is merged per compiled script before being remapped through emitted source maps to every executable fixture TS/TSX file. Per-file statements/lines/branches must reach95%; unimported modules fail. Type-only modules are identified from their syntax, not an unchanging filename exclusion. Source-map contents must match the tested source. The only currently unexercised route branch is its defensive unexpected-infrastructure catch; accepted payloads/provider modes cannot trigger it under the fixed compiler/runtime contract. It remains measured and inside the same threshold.

This initial fixture proves package installation, Node server execution and browser isolation. The editor and durable inspector below have separate acceptance paths. Run durable workers outside the lifetime of an HTTP request.

## Live graph and event inspector

Run `npm run demo:next`, open **http://localhost:54545** and follow **Inspect graphs and events** (or visit `/inspector`). Select account-flow, idle-definition or account-events. The SVG shows directed wiring and distinguishes defined, declared and active relationships with solid/dashed/dotted strokes. Keyboard-focus a graphic entity and press Enter/Space, or use the equivalent text buttons, to inspect component versions, ports, contract/schema descriptors and attribution. Full names remain in titles, details and the relationship table; SVG labels are shortened to fit cards. The graph's backend run state comes from the real inspection snapshot. The original flow page still echoes actual backend payload-validation verdicts.

Relationships update automatically without a refresh button. The local event demonstration removes a once subscriber, unsubscribes the ordinary subscriber, disposes the publisher, registers a new subscriber and emits again. It includes deliberately hostile-looking names to demonstrate safe text rendering; no label is HTML or executable code. Graph definitions remain present while idle. A disappeared selection shows the selection prompt rather than stale entity details.

GET `/api/inspection` owns one small real scope, a runtime run processing one sample packet, and a dispatcher for the connection. It subscribes to dispatcher topology changes and run completion, sends an initial safe snapshot, then sends coalesced current snapshots. Each frame has an increasing sequence; the queue holds at most one frame plus one latest pending frame. Disconnect/cancel or a60-second demo lease clears observers, timers and source registrations and cancels the owned run. Metadata-only lifecycle markers support cleanup proofs. There is no route-global session/run map. This demonstration restarts its local inventory on reconnection; applications must supply their own live source ownership and access control when adapting it.

The browser uses one native EventSource, with a1500ms server-specified retry interval. Interruption marks the retained display stale; automatic reconnection resets the connection sequence and receives a fresh authoritative snapshot. Old/disposed callbacks and older/duplicate frames cannot replace current state. Malformed inspection data closes the connection and displays an explicit error. Selection is local to the latest inventory, so switching sources does not start competing HTTP requests. The browser-safe shared model admits metadata; it does not evaluate application payload schemas.

Acceptance uses a server-only short-lease mode to prove real stream closure and reconnect without depending on browser offline emulation. Native tests also cover late callbacks, invalid frames, slow-reader coalescing, pre-abort/cancel/lease cleanup and observer failures. A source-map regression test preserves authored empty functions while rejecting the attribution of unmapped generated Webpack CSS stubs to a preceding closing brace. Disposable Next build workers flush V8 execution data before signal exit; both POSIX signals are tested. Coverage is checkpointed before full navigations so Chromium retains earlier same-URL interactions. Raw V8 ranges are merged before source remapping to reconcile partial switch executions across processes. Coverage gates and the never-imported-file negative control remain unchanged.

The topology inspector is read-only. Use the separate graph editor to drag and wire nodes, save graph revisions and export artifacts. The durable inspector reads persisted workflow progress. SSE hosting requires a Node deployment that supports streaming requests; a production integration must define authentication, source registration, proxy limits and appropriate lifetimes.

Coverage source-map alignment uses an in-memory generated padding column to neutralize the converter’s Babel-specific cross-file column-zero heuristic. Runtime assets and authored source mappings remain intact; a regression proves an unexecuted authored function stays uncovered and different-file locations stay distinct. The private invalid-definition startup test proves refusal before streaming, and a server-conditioned fixture test proves cancellation/disposal before run settlement.

## S18A: meaningful account execution

The inspector now runs accountId → sample lookup → summary with explicit versioned contracts. It looks up three invented records, awaits actual local service delays and derives same-job child packets; it is not a pass-through graph disguised as account loading. Node cards show purpose, component identity, port types, actual process state and channel counts. External ports explain what they feed or expose. Hostile labels remain in separate browser fixtures instead of the main example.

Packet markers and the selectable timeline use the runtime's real sent/received observations, full packet/job/run IDs, immediate lineage and elapsed time. They never resubmit data to simulate movement. The connected status is labeled Connection, separately from execution progress. Capture sample payloads is off by default; opting in starts a new local example and exposes only bounded public sample JSON. Restart or changing capture closes the previous stream and clears old results. Process/run state and counters remain authoritative; a received observation is not a business-success verdict. See [execution inspection](architecture/execution-inspection.md) for the optional base API and bounds.

Manual demos bind only localhost, with stable default port54545. An explicit override is supported:

```sh
npm run demo:next -- --port 54546
```

Invalid arguments fail before building. If the requested port is occupied, startup fails clearly; it never silently changes ports or terminates another application. Automated acceptance continues using ephemeral loopback ports, with separate localhost/bind/collision/cleanup proofs. This change does not configure your global host or network settings.

## S18B: live Pokémon HTTP graph

The home page includes **Open the live Pokémon demo**, linking directly to the run control. At /inspector, choose **Run live Pokémon example (capture public results)**. Navigation alone does not start external calls. This is an explicit opt-in to public network calls and capture of their public results. Three fixed names fork into concurrent stats/species lookups and collate through the production keyed join. Result cards show both branches; the same inspector shows packets, lineage, state and counters. Disable capture to keep just metadata. Run account example again returns to the deterministic local demo.

Data comes from [PokéAPI v2](https://pokeapi.co/docs/v2), a free/no-key, read-only API. The server caches successful public fetches for one hour per its fair-use policy. A run performs at most six GET fetches (cache hits may avoid origin calls); it does not guarantee six new origin requests. Browser reconnects create fresh demo runs using the same cache. No artificial live-service latency or retries are added. Height is in decimetres and weight in hectograms. Attribution is also visible in the UI.

Each HTTP node has a5-second operation budget; the whole three-job graph has20 seconds. These are demo settings, not recommended production defaults. The adapter refuses redirects, validates upstream data and matching names, reads at most512 KiB per response and propagates cancellation. Upstream failure/invalid data is visible as a failed run, never replaced with invented success data. Public availability is not a CI requirement.

```sh
npm run stress:http
```

This deliberately runs the full production Next acceptance suite, including the owned HTTP stress harness and source-mapped coverage gates. The stress case runs32 networks/96 jobs with8 concurrent networks, making192 actual loopback HTTP calls. It asserts exact correlation, results, lineage, channel drain and no unintended retries; reports timings and observed HTTP concurrency to http-stress.json in the printed evidence directory. It also exercises503, invalid JSON/schema, oversized bodies, socket loss, held-request timeout and disconnect cancellation. Timing observations are machine-dependent, not SLAs or proof of maximum capacity.

The server-only FBP_POKEMON_BASE_URL override exists for the test harness and permits only an HTTP127.0.0.1 origin with root path. It is not accepted from URL/query/body data. Automated browser/network tests use this owned service; public APIs never receive the stress load. No root framework source, dependencies, persistence or global machine configuration is changed.

Click a graph node (or its text equivalent) to open its input/output dialog. It groups retained received/sent observations by job, with named ports, JSON values when captured, identities and timing. Escape or Close returns focus to the node. Empty/evicted history and uncaptured/oversized values are labeled; missing observations are not inferred as missing business work.

The Pokémon results area has an **Output stage** selector for split, stats, species and final collated packets. Both the results area and JSON panes have bounded scrolling and keyboard access. Switching stages reads the retained trace and does not make more API calls. This remains observation, not replay or per-node diagnostic configuration.

## S24 live diagnostic controls

After `npm run demo:next`, open **http://localhost:54545/diagnostics**, or choose **Open live diagnostic controls** inside an existing node dialog. The controlled view shares the graph renderer, node dialog, compiler/runtime, S22 capture session and S23 JSONL export. Existing automatic account/Pokémon examples retain their EX1 behavior.

1. Choose local sample accounts or Pokémon HTTP branches. The new run starts idle with capture off; choosing Pokémon alone makes no provider calls.
2. Select a node by mouse, Enter or Space. Enable **Capture input data** and/or **Capture output data**. Wait for the host acknowledgement/epoch; the effective controls reflect host policy. Changing capture does not restart the run or recover old payloads.
3. Close the dialog with Escape or its button, then **Send three test jobs**. Each load uses three fresh job identities on this same run. Pokémon makes up to six public GETs using the existing provider restrictions/cache, with no automatic retry. Sample accounts stay offline.
4. Reopen a node and choose **Diagnostic job**. Inspect actual transfer ports, packet/job/immediate-parent IDs, bound operations/attempts, durations/outcomes and safe error codes. Node-scoped work is labeled rather than guessed. Uncaptured, evicted and UTF-8-truncated data have explicit reasons; scroll the bounded records pane.
5. **Download run diagnostic JSONL** in the dialog (or the page download button) exports the current run window. Payloads are omitted unless **Include retained captures in download** is explicitly selected. Turning capture off stops future collection; it does not erase prior retained records.

The demo retains256 diagnostic records and at most1024 UTF-8 bytes per captured payload. Oversize values show a complete-character prefix, original byte count and truncation notice; the prefix need not parse as JSON. It accepts at most10 serial loads/30 jobs per connection and rejects overlapping loads. Its60second permission/connection lease is a demo lifecycle setting, not a recommended service timeout. Source changes, navigation and **Start a new run** dispose the previous connection/run. Native SSE reconnect creates a fresh metadata-only run and does not replay test jobs or capture permission.

The local demo host explicitly owns at most16 connections. Each receives an unguessable capability; POSTs require the matching source, run, session and epoch, received loopback Host/protocol origin, strict known fields and at most4096 body bytes. Foreign/stale/closed/busy/over-limit controls are refused before their effect. That is a bounded local-demo authority boundary, not a production login/tenant-authorization service. Old callbacks/aborted requests cannot populate replacement views; downloads use short-lived browser URLs. The browser validates metadata and association only; backend/runtime payload contracts remain authoritative.

S24 adds no core schema, remote sink, persistence or graph editor. [S24 plan/receipt](cursor_plans/fbp-extensions/S24-execution.md) separates implementation, packaged browser/API/coverage proof and publication from merge. Test providers are owned loopback fixtures; provider availability is never correctness evidence.

## Product content review

Run `npm run demo:next` and open [Product content review](http://localhost:54545/content-review). Submit the chair form for a preview. Upload a JSON object with the same fields to use the same validation and graph. Set description or altText to an empty string for actionable findings. Set archived to true to see why the input was filtered. Open the explanation beneath the result to see the recorded decisions and packet ancestry.

The media selector simulates slow work, one retryable error and invalid output using a local service. Cancel sends the request abort signal to the graph. A content finding is normal report data. Invalid node output terminates the run.

Run `npm run test:content-workspace` to build this same app in a fresh npm workspace. The command writes a workspace manifest and lockfile from the pinned package inputs, installs third-party dependencies, links the framework source, and builds the library before Next. It then edits only the temporary framework source, rebuilds and restarts the app, and verifies the changed review outcome. The application nodes stay in the app. A framework edit requires rebuilding the framework and restarting the Next production build.

The installed acceptance suite captures a synthetic chair run, substitutes reviewed values, writes a sanitized test scaffold and replays the fixture through the testing API. The live browser view exposes lineage and decisions without turning arbitrary user input into an export.

See the [S24E execution receipt](cursor_plans/fbp-extensions/S24E-execution.md).

## Build and test a graph in the editor

Open **Graph editor** and expand **First-run walkthrough**. The practice draft opens in a separate tab. Add and configure two Inventory Alert nodes, wire them together, expose graph ports, and validate the draft. Run the supplied test input to inspect the intermediate and final payloads. The first node uses a threshold of 5 and emits `low: true` for quantity 4. The second uses a threshold of 2 and emits `low: false`. Closing the practice tab discards its session-only edits.

The demo imports `GraphEditor` and `event-driven-design-editor/styles.css` through their public entry points. Build the application registry and inject any services in server-only code. Send the browser only the catalog from `describeRegistry`. For a working service-injection example, see [the content review node definitions](../fixtures/next-consumer/lib/content-review/nodes.ts) and [their graph](../fixtures/next-consumer/lib/content-review/graph.ts). Authors and agents can change a registered node in source and exercise it independently with `runNode` before adding it to a graph. Keep credentials and service instances in the host, and use owned fixture services when testing.

### Reopen a local saved draft

Choose **Open saved draft** in the loopback demo. Changes autosave after a short pause, and **Save draft now** flushes pending edits. The status shows the last committed revision. If a save fails or another tab wins a revision conflict, your current edits stay in the tab. Reopen the saved draft in another tab to compare. Practice and test samples remain session-only.

`npm run demo:next` uses `.nodeflow-drafts.sqlite` in the checkout. Set `FBP_DRAFT_DATABASE` to use a different absolute path. The loopback fixture uses one fixed workspace and one named draft. An application exposing draft storage to users must provide its own workspace authorization.

## Durable workflow inspector

The optional editor exports `DurableRunInspector`. The host supplies an authorized progress endpoint and optional graph origin map. It renders persisted run state separately from connection health and refreshes on reconnect. Cancel, approve and resolve go through separately authorized server commands. The packaged acceptance fixture provides configured runs and a disposable PostgreSQL database. For a standalone workflow to try locally, see the [approval demo](../examples/durable/README.md) and [operations runbook](runbooks/operate-durable-host.md).

## Equipment adoption paths

The [equipment entry](../examples/durable/equipment/README.md), [shared human/agent instructions](../examples/durable/equipment/adoption/starter/INSTRUCTIONS.md), [walkthrough](../examples/durable/equipment/adoption/WALKTHROUGH.md) and [recovery guide](../examples/durable/equipment/adoption/RECOVERY.md) cover the local schema13/next.2 demo. `/equipment` displays saved graph/run state and authorized actions using its server-configured principal/session/CSRF boundary. It does not start workers or confirm business results automatically. Offline validation is not runtime authority; the walkthrough uses a fresh packed CLI/host fixture, not a new UI or the full T8 acceptance campaign.
