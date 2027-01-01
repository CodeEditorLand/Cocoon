# [Cocoon][Cocoon] 🦋 Source Batch and Ownership Map

This map groups the [`Cocoon`][Cocoon] 🦋 source tree into the batches used for
review, ownership, and change planning. Every batch lists the paths that exist
in the tree, the entry points that expose it, the contract that binds it, and
the owner who can approve a change. The batches are ownership groups, not a
build order.

---

## Table of Contents 📑

1. [Batch Overview](#batch-overview)
2. [Batch 0 - Build and Configuration](#batch-0---build-and-configuration)
3. [Batch 1 - Process Entry and Hosting](#batch-1---process-entry-and-hosting)
4. [Batch 2 - Protocol Boundaries](#batch-2---protocol-boundaries)
5. [Batch 3 - Handler Bridge](#batch-3---handler-bridge)
6. [Batch 4 - Diagnostics and Observability](#batch-4---diagnostics-and-observability)
7. [Batch 5 - Generated and Policy](#batch-5---generated-and-policy)
8. [Batch 6 - Verification](#batch-6---verification)
9. [Batch 7 - Documentation](#batch-7---documentation)
10. [Ownership Matrix](#ownership-matrix)
11. [Change Order and Boundaries](#change-order-and-boundaries)
12. [Review Checklist](#review-checklist)
13. [Related Documentation](#related-documentation)

---

## Batch Overview 🧭

| Batch | Name                          | Paths                                                                                                                                                                        | Files                            | Owner                                            | Entry points                                                                                    |
| ----- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| 0     | Build and Configuration       | `Source/Configuration/**`, `Source/Export.ts`, `Source/Command.ts`, `Source/Command/**`, `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`, `Configuration/**` | 62 authored plus compiled output | [`Cocoon`][Cocoon] 🦋                            | `Source/Configuration/BundlePlan.ts`, scripts                                                   |
| 1     | Process Entry and Hosting     | `Source/Bootstrap/**`                                                                                                                                                        | 35                               | [`Cocoon`][Cocoon] 🦋                            | `Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Child.ts`, `Worker.ts`, `Stdio.ts`           |
| 2     | Protocol Boundaries           | `Source/Protocol/**`                                                                                                                                                         | 828                              | [`Cocoon`][Cocoon] 🦋                            | 15 top-level barrels plus `Source/Protocol/Generated/`                                          |
| 3     | Handler Bridge                | `Source/Bridge/**`                                                                                                                                                           | 5                                | [`Cocoon`][Cocoon] 🦋                            | `Source/Bridge/MainContext.ts`                                                                  |
| 4     | Diagnostics and Observability | `Source/Debug/**`, `Source/Hooks/**`, `Source/Telemetry/**`, `Source/Services/Dev/**`, `Source/Utility/Land/Fix/**`                                                          | 50                               | [`Cocoon`][Cocoon] 🦋                            | `Source/Debug/Server.ts`, `Source/Hooks/Enabled.ts`, `Source/Telemetry/OTLPBridge.ts`           |
| 5     | Generated and Policy          | `Source/Protocol/Generated/**`                                                                                                                                               | 5                                | [`Maintain`][Maintain] 💪🏻, [`Cocoon`][Cocoon] 🦋 | `Source/Protocol/Generated/MainThreadProtocol.ts`, `Source/Protocol/Generated/ReversePolicy.ts` |
| 6     | Verification                  | `Test/**`, `vitest.config.ts`, `tsconfig.check.json`, `tsconfig.json`                                                                                                        | 46 TS files                      | [`Cocoon`][Cocoon] 🦋                            | `Test/*.test.ts`, `vitest.config.ts`                                                            |
| 7     | Documentation                 | `Documentation/GitHub/**`, `README.md`, `CHANGELOG.md`                                                                                                                       | -                                | [`Cocoon`][Cocoon] 🦋 docs                       | `Documentation/GitHub/README.md`                                                                |

> [!NOTE]
>
> `Source/` holds 980 TypeScript files: 10 top-level directories plus
> `Export.ts`, `Command.ts`, and three scripts. Batch 2 counts include the
> generated tables under `Source/Protocol/Generated`; Batch 5 counts those same
> files from the generated-and-policy side. Batch 0 counts `Source/Export.ts`,
> `Source/Command.ts`, `Source/Command/**`, and the `Source/Configuration` tree;
> the `Source` root scripts are listed separately in the batch table.

---

## Batch 0 - Build and Configuration 📦

**Scope:** `Source/Configuration/**` (57 TypeScript files), `Source/Export.ts`,
`Source/Command.ts` and `Source/Command/**` (3 files), `Source/Run.sh`,
`Source/prepublishOnly.sh`, `Source/Smoke.mjs`, and the compiled output under
`Configuration/**`.

**Entry points:**

- `Source/Configuration/Route.ts` mirrors [`Vine`][Vine] 🌿's route record and
  policy table.
- `Source/Configuration/Variants.ts` defines content variants, hosting rows,
  transport rows, and selection functions.
- `Source/Configuration/BundlePlan.ts` writes the define and target files that
  `Rest Bundle` reads.
- `Source/Run.sh`, `Source/prepublishOnly.sh`, and `Source/Smoke.mjs` are the
  [`Cocoon`][Cocoon] 🦋 build and smoke scripts.

**Contract:**

- `RoutePolicies` has 80 rows, `ProfilePresets` 39, `Overlays` 13, and
  `MountainPresets` 23. `PolicyOf`, `AllowsPeer`, and `TLSEnabled` are the
  policy decisions shared by `Source/Protocol/Relay.ts` and the build.
- `Variants` maps `Main`, `Child`, `Bridge`, `Hooks`, `Bundle`, and `Source`.
  `HostingVariants` and `TransportVariants` keep every hosting and transport
  row, including the `WASM` row with `Supported: false`.
- `Source/Export.ts` declares the export dialect and payload contracts
  (`cocoon.ext-host@0.1|protocol,relay,service`) scanned by
  [`Exchange`][Exchange] 🔁; it is not a runtime registry.
- `Configuration/**` is compiled output. Do not edit `Configuration/*.js` by
  hand; build it from `Source/Configuration` with `Rest Compile`.

**Consumers:** `Source/Protocol/Relay.ts` and `Source/Protocol/Server.ts` read
the route policy; `Source/Bootstrap/Implementation/Cocoon/Main.ts` and
`Source/Configuration/BundlePlan.ts` read the variant and bundle tables;
`Source/prepublishOnly.sh` reads the content variant and build mode.

**Verification:** `Test/RouteParity.test.ts`, `Test/Variants.test.ts`, and
`Source/Smoke.mjs`.

---

## Batch 1 - Process Entry and Hosting 🚀

**Scope:** `Source/Bootstrap/**` (35 TypeScript files), including
`Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Child.ts`, `Worker.ts`,
`Stdio.ts`, `Port.ts`, `Hosting.ts`, and `Lifecycle.ts`, plus their Function,
Interface, Type, and Value directories.

**Entry points:**

- `Main.ts` is the composition root for the `Main` content variant and the
  default hosting path.
- `Child.ts` is the `Child` content variant entry; `Worker.ts` and `Stdio.ts`
  are the worker and stdio hosting entries.
- `Port.ts` runs the shared Ready/InitData/Initialized handshake over a
  `MessagePortLike` transport.

**Contract:**

- `HostingPlan()` selects `CocoonInProcess`, `CocoonChild`, `WebWorker`,
  `ServerChild`, `None`, or `Unsupported`. `WASM` and unknown names throw
  `Cocoon:Hosting:<Name>:Unsupported`.
- `TransportPlan()` and `SocketSource()` select `Pipe`, `Bridge`,
  `InheritedSocket`, `MessagePort`, or `Stdio`. `WebWorker` requires
  `MessagePort`; `MessagePort` requires `WebWorker` hosting.
- `Main.ts` is the only composition root that starts the [`Cocoon`][Cocoon] 🦋
  [`Vine`][Vine] 🌿 server on the listener path and imports [`Rest`][Rest] ⛱️'s
  extension host in-process. It sets `LAND_VSCODE_OUT`,
  `VSCODE_EXTHOST_IPC_HOOK`, `VSCODE_PARENT_PID`, and `_VSCODE_FILE_ROOT`.
- `Lifecycle.ts` supplies `ExitCodeName`, `TerminationBudgetMs` (5000 ms),
  `ReconnectionGraceMs`, `WatchParent`, and `TerminateChild`.

**Consumers:** The package entry for the `Main` and `Child` bundles; the smoke
script loads the bundled `Main.js` and exercises route smokes.

**Verification:** `Test/Handshake.test.ts`, `Test/Socket.test.ts`,
`Test/ReverseDefaults.test.ts`, `Test/Runtime.test.ts`, and the route smokes in
`Source/Smoke.mjs`.

---

## Batch 2 - Protocol Boundaries 🔌

**Scope:** `Source/Protocol/**` (828 TypeScript files), including the 15
top-level barrels and the `Source/Protocol/Generated/` directory.

**Entry points:**

- `MainContext.ts`, `Relay.ts`, `Reply.ts`, `Reverse.ts`, `Drive.ts`,
  `InitData.ts`, `Handshake.ts`, `Socket.ts`, `Server.ts`, `Rest.ts`,
  `Tiles.ts`, `Latency.ts`, `EditorFlow.ts`, `ReverseDefaults.ts`, and
  `RunLog.ts`.

**Contract:**

- **MainContext** classifies every method from the generated table: 6 `Native`
  bootstrap replies, 559 `Relay` methods, 0 `Upstream`, and explicit `Discard`
  for undeclared methods. `Classify` records a reason for every path. **Reply**
  routing (`Reply.ts` `ResolveReplyDisposition`) chooses whether a route
  answers, refuses with `NoRendererSink`, or forwards.
- **Relay** applies route policy before any socket and POSTs
  `/Vine.CocoonService/ProcessMountainRequest` to [`Mountain`][Mountain] ⛰️. A
  policy or address violation rejects with `Relay:*`; an unmapped MainContext
  method records `Passthrough` and resolves `undefined`.
- **Server** binds `127.0.0.1:${COCOON_GRPC_PORT || 50052}` and serves
  `ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, and
  `OpenChannelFromMountain`. The token check is skipped only when
  `VINE_AUTH_TOKEN` is unset or empty.
- **Reverse** maps the derived route rows (345 notification keys and 336 request
  rows over 677 distinct routes, 681 rows, after `Maintain Codegen Reverse`)
  onto `ExtHostContext` proxies with per-dispatcher state; the generated
  `ReverseProtocol.ts` proxies and shapes and the `ReverseAdapters.ts` rows
  supply transparent marshalling for the pass-through routes.
- **Drive** calls `$initializeWorkspace`, `$initializeConfiguration`,
  `$acceptConfigurationChanged`, `$startExtensionHost`, and `$activateByEvent`,
  plus `$deltaExtensions` for a runtime extension delta.
- **InitData** reads `LAND_INIT_DATA_FILE` when present; otherwise it
  synthesizes from the [`Rest`][Rest] ⛱️ product, extension scan, storage, and
  log roots.
- **Handshake** is a one-way `wait-ready` -> `wait-initialized` -> `rpc` state
  machine with a 30000 ms default timeout.
- **Socket** owns the listener and inherited descriptor. [**Rest**][Rest] ⛱️
  resolves the compiled extension host. **Tiles** declares 12 tile rows and
  InitData defaults. **Latency** declares budgets and measurement.
- **EditorFlow** keeps the per-dispatcher document, editor, selection, and tab
  mirror. **ReverseDefaults** owns buffers, terminate-frame send, the lifecycle
  cell, and storage-call tracking.

**Consumers:** Batch 1 composes the protocol; Batch 3 wires MainContext
handlers; Batch 4 reads the MainContext ledger and hooks; the debug `/health`
route exposes the ledger.

**Verification:** `Test/MainContext.test.ts`, `Test/Tiles.test.ts`,
`Test/Reverse.test.ts`, `Test/Protocol/ReverseRoutes.test.ts`,
`Test/Protocol/ReverseAudit.test.ts`, `Test/Relay.test.ts`,
`Test/RelayIntegration.test.ts`, `Test/InitData.test.ts`,
`Test/ReverseDefaults.test.ts`, `Test/Latency.test.ts`,
`Test/DropFileData.test.ts`, `Test/Boundary.test.ts`, and
`Test/Markers.test.ts`.

---

## Batch 3 - Handler Bridge 🌉

**Scope:** `Source/Bridge/**` (2 TypeScript files):
`Source/Bridge/MainContext.ts` and
`Source/Bridge/MainContext/Function/RegisterBridge.ts`.

**Entry point:** `Source/Bridge/MainContext.ts` is both the module barrel and
the `Bridge` content variant entry.

**Contract:**

- `RegisterBridge(RPC, MainContext, Ledger?, Relay?, Telemetry?, Classifier?)`
  registers one MainContext handler per identifier through
  `RegisterMainContext`.
- It delegates classification to `Source/Protocol/MainContext.ts` and transport
  to `Source/Protocol/Relay.ts`. It owns no classification, transport, or state.
- `Main.ts` supplies a `TrackedRelay` wrapper that counts storage RPCs and a
  telemetry hook that forwards `$publicLog`/`$publicLog2` events.

**Consumers:** `Main.ts` and the `Bridge` content variant.

**Verification:** `Test/MainContext.test.ts`, `Test/MainContextReceipt.test.ts`,
and `Test/Runtime.test.ts`.

---

## Batch 4 - Diagnostics and Observability 🩺

**Scope:** 50 TypeScript files across `Source/Debug/**` (16), `Source/Hooks/**`
(16), `Source/Telemetry/**` (15), `Source/Services/Dev/**` (2), and
`Source/Utility/Land/Fix/**` (1).

**Entry points:**

- `Source/Debug/Server.ts` is the loopback inspection server.
- `Source/Hooks/Enabled.ts` gates optional hooks; `Telemetry.ts`, `Debug.ts`,
  and `DevLog.ts` forward to their underlying modules.
- `Source/Telemetry/Configuration.ts` reads `Pipe`, `Emit`, and `Capture`;
  `Source/Telemetry/OTLPBridge.ts` posts spans.
- `Source/Services/Dev/Log.ts` and `Source/Utility/Land/Fix/Log.ts` are the two
  loggers.

**Contract:**

- The debug server starts only when `DebugServer` selects `cocoon` or `both`,
  binds loopback on `DebugServerPortCocoon` (default `9934`, `0` = ephemeral),
  and serves `/health`, `/layers`, `/extensions`, `/commands`, `/processes`,
  `/execute`, and `/command`. It has no production guard.
- `LAND_COCOON_HOOKS` enables all hooks when unset or empty, disables all when
  `none`, and otherwise enables only the named hooks.
- Telemetry is OTLP-only and dev-opt-in: `Emit` is true only when `Emit` and
  `Capture` are true and `NODE_ENV !== "production"`. `OTLPBridge` POSTs one
  `resourceSpans` payload to `<Pipe>/v1/traces` with a 200 ms timeout, disables
  export on the first failure, and never retries.
- `.env.Land.Telemetry` sets `Pipe=http://127.0.0.1:4318`, `Emit=false`,
  `Capture=false`, `Trace=`, and `Record=0`. `Record` gates
  [`Mountain`][Mountain] ⛰️'s dev-log file sink.
- `Trace` controls `[DEV:<TAG>]` output; `Mend` controls `[LandFix:<Tag>]` mode
  and allowlist.

**Consumers:** `Main.ts` registers the debug health hook and the telemetry hook;
the hooks wrap the underlying modules; the debug `/health` route exposes
`bridge.MainContext` and `Lifecycle`.

**Verification:** `Test/Runtime.test.ts` covers logging, telemetry, debug server
behavior, and build-option gates; `Test/Boundary.test.ts` and
`Test/Markers.test.ts` cover boundary markers.

---

## Batch 5 - Generated and Policy 🧾

**Scope:** `Source/Protocol/Generated/**` (5 files).

| File                                              | Kind              | Owner                                                | Change process                                                                          |
| ------------------------------------------------- | ----------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `Source/Protocol/Generated/MainThreadProtocol.ts` | Generated         | [`Maintain`][Maintain] 💪🏻 Codegen MainThreadProtocol | Regenerate from Rest protocol facts and the typed Maintain policy; do not hand-edit     |
| `Source/Protocol/Generated/ReverseProtocol.ts`    | Generated         | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Regenerate from the Rest protocol facts; do not hand-edit                               |
| `Source/Protocol/Generated/ReverseAdapters.ts`    | Generated         | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Regenerate from the derived reverse route rows; do not hand-edit                        |
| `Source/Protocol/Generated/ReversePolicy.ts`      | Authored + parity | [`Cocoon`][Cocoon] 🦋                                | Edit the policy, then run `Maintain Codegen Reverse`                                    |
| `Source/Protocol/Generated/ReverseRoutes.ts`      | Generated         | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Regenerate from the policy, [`Rest`][Rest] ⛱️ protocol facts, and Mountain/Vine senders |

**Contract:**

- `Source/Protocol/Generated/MainThreadProtocol.ts` (Maintain Codegen
  `MainThreadProtocol`, the owner of the Cocoon table) reports 89 shape rows
  over 86 shapes, 565 methods, 565 `Relay` rows, 0 `Upstream` rows, and a digest
  over canonical method rows. `Source/Protocol/MainContext/Value/Generated.ts`
  re-exports the summary derived by `Inventory.ts`; `Classify.ts` reads the
  table through `Find_Method`.
- `Source/Protocol/Generated/ReversePolicy.ts` holds the authored route key
  groups, bindings, kind overrides, and audit tables, plus the generated
  `RouteFacts` parity output. `Source/Protocol/Generated/ReverseRoutes.ts` is
  the generated route output.
- Generated files are never edited by hand. `Source/Protocol/Generated/*.ts`
  generated files carry a generated-file header.

**Consumers:** Batch 2 imports the generated MainContext table and the reverse
route rows. Batch 6 proves the table against the generated
`MainThreadProtocol.ts` rows and digest and the audit policy.

**Verification:** `Test/MainContext.test.ts`,
`Test/Protocol/MainThreadProtocolGeneration.test.ts`,
`Test/Protocol/ReverseRoutes.test.ts`, `Test/Protocol/ReverseAudit.test.ts`, and
`Test/RouteParity.test.ts`.

---

## Batch 6 - Verification 🧪

**Scope:** `Test/**` (`Test/**/*.test.ts` suites, plus fixtures under
`Test/Fixtures`), `vitest.config.ts`, `tsconfig.check.json`, and
`tsconfig.json`.

**Entry points:**

- `pnpm test` runs `vitest --run` over `Test/**/*.test.ts`.
- `pnpm type-check` runs `tsc --noEmit -p tsconfig.check.json` over `Source`,
  `Test`, and `Configuration/Generated`.
- `pnpm smoke` runs `Source/Smoke.mjs`.
- `pnpm run gate` runs tests, type check, and smoke in order.

**Contract:**

- `vitest.config.ts` runs files sequentially (`fileParallelism: false`,
  `maxWorkers: 1`, `minWorkers: 1`) with 15 s test and hook timeouts.
- Tests read the real generated table
  (`Source/Protocol/Generated/MainThreadProtocol.ts`) and the generated reverse
  rows rather than copying them.
- `Test/Fixtures/Rest` holds minimal [`Rest`][Rest] ⛱️ fixtures; it is not a
  real [`Rest`][Rest] ⛱️ output.
- `Source/Smoke.mjs` builds every content variant, load-checks outputs, runs
  route smokes R1/R2/R3/R4/R5/R10/R30/R31/R33, and writes
  `Target/receipts/Build.json`.

**Consumers:** Every batch; a change to a batch updates its matching gate.

**Verification:** The gate is the verification. `pnpm run gate` is the final
check before a change is proposed.

---

## Batch 7 - Documentation 📖

**Scope:** `Documentation/GitHub/**` and the root `README.md` and
`CHANGELOG.md`.

**Entry points:** `Documentation/GitHub/README.md` is the entry page. The GitHub
documentation set is:

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Integration Reference][CocoonImplementationPlan] - [`Wind`][Wind] 🍃 and
  [`Mountain`][Mountain] ⛰️ integration contract
- [Implementation Summary][CocoonImplementationSummary] - subsystem map and
  capabilities
- [Source Reference][SourceRefactoringPlan] - module map and data flow
- [Source Conventions][RefactoringStrategy] - file, naming, and ownership rules
- [Batch and Ownership Map][RefactoringBatchPlan] - this map
- [VS Code Validation Checklist][VsCodeValidationChecklist] - parity checks

**Contract:**

- Documentation describes current state and current paths. Every source path in
  a backtick must resolve under the Element root; every relative Markdown link
  must resolve to an existing document.
- Tables, diagrams, callouts, and code-block labels follow the GitHub
  documentation style: H1 title, `---`, a numbered `## Table of Contents`,
  `---`, H2 sections with emoji, and the standard [`Cocoon`][Cocoon] 🦋 footer.
- A documentation change that describes a behavior change is reviewed with the
  matching source batch.

**Verification:** Path and link checks, Prettier `--check` on changed files, and
review against the source tree.

---

## Ownership Matrix 👥

| Path or surface                                   | Owner                                                | [`Cocoon`][Cocoon] 🦋's authority                                                              | Approval for a change                                                                            |
| ------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `Source/Configuration/**`                         | [`Cocoon`][Cocoon] 🦋                                | Owns the route mirror and the derived variant projection                                       | [`Cocoon`][Cocoon] reviewer; parity test with Vine/Mountain                                      |
| `Source/Bootstrap/**`                             | [`Cocoon`][Cocoon] 🦋                                | Owns process entry, hosting, and handshake port                                                | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Protocol/**`                              | [`Cocoon`][Cocoon] 🦋                                | Owns MainContext, Relay, Reverse, Drive, InitData, Server, Socket, EditorFlow, ReverseDefaults | [`Cocoon`][Cocoon] reviewer; protocol changes also review Rest facts and Maintain Codegen owners |
| `Source/Bridge/**`                                | [`Cocoon`][Cocoon] 🦋                                | Owns handler wiring only                                                                       | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Debug/**`                                 | [`Cocoon`][Cocoon] 🦋                                | Owns the loopback inspection server                                                            | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Hooks/**`                                 | [`Cocoon`][Cocoon] 🦋                                | Owns hook gating and forwarding                                                                | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Telemetry/**`                             | [`Cocoon`][Cocoon] 🦋                                | Owns OTLP configuration and export                                                             | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Services/Dev/**`                          | [`Cocoon`][Cocoon] 🦋                                | Owns the `[DEV:<TAG>]` logger                                                                  | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Utility/Land/Fix/**`                      | [`Cocoon`][Cocoon] 🦋                                | Owns the `[LandFix:<Tag>]` logger                                                              | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Source/Export.ts`                                | [`Cocoon`][Cocoon] 🦋 and [`Exchange`][Exchange] 🔁  | Declares the export dialect and payload contracts                                              | [`Cocoon`][Cocoon] reviewer; [`Exchange`][Exchange] scan must still resolve                      |
| `Source/Protocol/Generated/ReversePolicy.ts`      | [`Cocoon`][Cocoon] 🦋                                | Authored policy input plus generated `RouteFacts` parity output                                | [`Cocoon`][Cocoon] reviewer; regenerate `ReverseRoutes.ts`                                       |
| `Source/Protocol/Generated/ReverseRoutes.ts`      | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Generated output                                                                               | Regenerate; do not hand-edit                                                                     |
| `Source/Protocol/Generated/MainThreadProtocol.ts` | [`Maintain`][Maintain] 💪🏻 Codegen MainThreadProtocol | Consumer of the generated MainContext table                                                    | Regenerate; do not hand-edit                                                                     |
| `Configuration/*.js`                              | [`Rest`][Rest] ⛱️ Compile                            | Compiled output from `Source/Configuration`                                                    | Rebuild; do not hand-edit                                                                        |
| `Target/**`                                       | [`Rest`][Rest] ⛱️ Compile and [`Rest`][Rest] Bundle  | Build output                                                                                   | Rebuild; not source                                                                              |
| `Test/**`                                         | [`Cocoon`][Cocoon] 🦋                                | Owns gates and fixtures                                                                        | [`Cocoon`][Cocoon] reviewer                                                                      |
| `Documentation/GitHub/**`                         | [`Cocoon`][Cocoon] 🦋 docs                           | Owns current documentation                                                                     | [`Cocoon`][Cocoon] docs reviewer                                                                 |
| Compiled VS Code tree                             | [`Rest`][Rest] ⛱️                                    | Consumer and host                                                                              | [`Rest`][Rest] owner                                                                             |
| [`Vine`][Vine] 🌿 route and protocol              | [`Vine`][Vine] and [`Mountain`][Mountain] ⛰️         | Mirror in `Source/Configuration/Route.ts`                                                      | Vine/Mountain owner for the contract; [`Cocoon`][Cocoon] 🦋 for the mirror                       |
| Policy, state, health, restart                    | [`Mountain`][Mountain] ⛰️                            | Client and server boundary                                                                     | [`Mountain`][Mountain] owner                                                                     |
| UI and channel bridge                             | [`Wind`][Wind] 🍃 and [`Sky`][Sky] 🌌                | Consumer                                                                                       | Wind/Sky owner                                                                                   |
| Rust/WASM extension host                          | [`Grove`][Grove] 🌳                                  | Separate Element                                                                               | [`Grove`][Grove] owner                                                                           |
| Build, update, and format CLI                     | [`Maintain`][Maintain] 💪🏻                            | [`Cocoon`][Cocoon] 🦋 keeps its own build and smoke scripts                                    | [`Maintain`][Maintain] owner for the CLI; [`Cocoon`][Cocoon] for its scripts                     |

> [!IMPORTANT]
>
> Ownership is about change authority, not code location. A change in
> [`Cocoon`][Cocoon] 🦋 that alters a [`Rest`][Rest] ⛱️ protocol fact, a
> Maintain-generated table, a [`Vine`][Vine] 🌿 route row, or a
> [`Mountain`][Mountain] ⛰️ policy needs the owner of that surface in review
> even when the edit lands in `Source/`.

---

## Change Order and Boundaries 🧭

Batches are numbered for grouping, not for build order. The dependency order for
a change is:

1. **Batch 0 and Batch 5** - the configuration, route, variant, and generated
   policy surfaces.
2. **Batch 2** - the protocol boundaries that consume those surfaces.
3. **Batch 3 and Batch 4** - handler wiring and diagnostics that consume the
   protocol.
4. **Batch 1** - the composition root that wires everything together.
5. **Batch 6** - the gates that prove the result.
6. **Batch 7** - the documentation that describes the result.

### Change recipes

| Change                                     | Batches to touch                                                                                                                             | Gates to run                                                                                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Route or policy row                        | Batch 0 (`Source/Configuration/Route.ts`), Batch 5 (`ReversePolicy.ts` when the reverse route changes), Batch 2 (`Relay`/`Server` consumers) | `Test/RouteParity.test.ts`, `Test/Relay.test.ts`                                                    |
| Variant, hosting, or transport row         | Batch 0 (`Source/Configuration/Variants.ts`), Batch 1 (`Hosting.ts`/`Port.ts`), Batch 2 (`Socket.ts`)                                        | `Test/Variants.test.ts`, `Test/Handshake.test.ts`, `Test/Socket.test.ts`                            |
| MainContext classification or native reply | Batch 5 (generated table if the method set changes), Batch 2 (`MainContext.ts`), Batch 3 (`RegisterBridge`)                                  | `Test/MainContext.test.ts`, `Test/Tiles.test.ts`, `Test/MainContextReceipt.test.ts`                 |
| Reverse route key or target                | Batch 5 (`ReversePolicy.ts`, regenerate `ReverseRoutes.ts`), Batch 2 (`Reverse.ts` and its route directory)                                  | `Test/Reverse.test.ts`, `Test/Protocol/ReverseRoutes.test.ts`, `Test/Protocol/ReverseAudit.test.ts` |
| InitData field or default                  | Batch 2 (`InitData.ts`), Batch 1 (`Main.ts`/`Port.ts` consumers)                                                                             | `Test/InitData.test.ts`                                                                             |
| Handshake or socket behavior               | Batch 2 (`Handshake.ts`/`Socket.ts`), Batch 1 (`Port.ts`/`Main.ts`)                                                                          | `Test/Handshake.test.ts`, `Test/Socket.test.ts`                                                     |
| Editor flow or reverse state               | Batch 2 (`EditorFlow.ts`, `Reverse.ts`, `ReverseDefaults.ts`)                                                                                | `Test/Reverse.test.ts`, `Test/ReverseDefaults.test.ts`                                              |
| Telemetry, debug, or logging               | Batch 4 (`Source/Debug`, `Source/Hooks`, `Source/Telemetry`, `Source/Services/Dev`, `Source/Utility/Land/Fix`)                               | `Test/Runtime.test.ts`                                                                              |
| Export surface                             | Batch 0 (`Source/Export.ts`), Batch 2 (if the runtime surface changes)                                                                       | `Test/MainContext.test.ts`, `Test/Boundary.test.ts`, [`Exchange`][Exchange] 🔁 scan                 |
| Documentation only                         | Batch 7                                                                                                                                      | Path/link checks, Prettier `--check`                                                                |

### Boundaries not to cross

- Do not edit `Source/Protocol/Generated/MainThreadProtocol.ts` or
  `Source/Protocol/Generated/ReverseRoutes.ts` by hand.
- Do not move route or policy decisions into `Source/Bridge`; the bridge only
  wires handlers.
- Do not add a second transport or classification table outside
  `Source/Protocol`; the protocol boundary is the single owner.
- Do not add a process-wide state map without a reset path or a documented
  fallback reason.
- Do not put UI rendering or window state in [`Cocoon`][Cocoon] 🦋; that belongs
  to [`Wind`][Wind] 🍃 and [`Sky`][Sky] 🌌 through [`Mountain`][Mountain] ⛰️.
- Do not reimplement the `vscode` API; [`Rest`][Rest] ⛱️ owns the extension
  host.
- Do not add a default child process; hosting is selected by the route and
  environment.
- Do not let documentation name a path that does not exist under the Element
  root.

> [!NOTE]
>
> A batch boundary is a review boundary, not a hard wall. A single change may
> touch several batches, but the owner of each touched batch should see the
> change, and the gates for each batch should run before the change is proposed.

---

## Review Checklist ✅

- [ ] The change identifies its batch and owner.
- [ ] Cross-batch consumers are updated (configuration to protocol, protocol to
      bridge, protocol to entry, diagnostics to entry).
- [ ] Generated files were regenerated through
      `Maintain Codegen MainThreadProtocol` or `Maintain Codegen Reverse`, not
      edited by hand.
- [ ] New route or policy rows are mirrored in `Source/Configuration/Route.ts`
      and proven by `Test/RouteParity.test.ts`.
- [ ] New reverse routes have a `ReversePolicy.ts` entry, a regenerated
      `ReverseRoutes.ts`, and an audit entry.
- [ ] New MainContext methods are in the generated table and in the matching
      `Test/MainContext.test.ts` / `Test/Tiles.test.ts` expectations.
- [ ] New state is per dispatcher or reset on session start.
- [ ] The batch's tests and `pnpm run gate` pass.
- [ ] `node_modules/.bin/prettier.cmd --check` passes on changed files.
- [ ] Documentation paths and links resolve; documentation describes current
      state and current paths.
- [ ] `Source/Export.ts` still resolves for [`Exchange`][Exchange] 🔁 if the
      export surface changed.

---

## Related Documentation 📖

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Integration Reference][CocoonImplementationPlan] - [`Wind`][Wind] 🍃 and
  [`Mountain`][Mountain] ⛰️ integration contract
- [Implementation Summary][CocoonImplementationSummary] - subsystem map and
  capabilities
- [Source Reference][SourceRefactoringPlan] - module map and data flow
- [Source Conventions][RefactoringStrategy] - file, naming, and ownership rules
- [VS Code Validation Checklist][VsCodeValidationChecklist] - parity checks
- [`Rest`][Rest] ⛱️ - compiled VS Code tree owner
- [`Mountain`][Mountain] ⛰️ - native host and process supervisor
- [`Vine`][Vine] 🌿 - gRPC contract
- [`Grove`][Grove] 🌳 - Rust/WASM extension host

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)

---

## Reference Links 🔗

[Air]:
	https://github.com/CodeEditorLand/Air/blob/Current/Documentation/GitHub/README.md
[Cache]:
	https://github.com/CodeEditorLand/Cache/blob/Current/Documentation/GitHub/README.md
[Cocoon]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/README.md
[Common]:
	https://github.com/CodeEditorLand/Common/blob/Current/Documentation/GitHub/README.md
[Echo]:
	https://github.com/CodeEditorLand/Echo/blob/Current/Documentation/GitHub/README.md
[Editor]: https://github.com/DependencyCodeEditorLand/Editor
[Exchange]:
	https://github.com/CodeEditorLand/Exchange/blob/Current/Documentation/GitHub/README.md
[Grove]:
	https://github.com/CodeEditorLand/Grove/blob/Current/Documentation/GitHub/README.md
[Land]: https://github.com/CodeEditorLand/Land
[Maintain]:
	https://github.com/CodeEditorLand/Maintain/blob/Current/Documentation/GitHub/README.md
[Mist]:
	https://github.com/CodeEditorLand/Mist/blob/Current/Documentation/GitHub/README.md
[Mountain]:
	https://github.com/CodeEditorLand/Mountain/blob/Current/Documentation/GitHub/README.md
[Rest]:
	https://github.com/CodeEditorLand/Rest/blob/Current/Documentation/GitHub/README.md
[SideCar]:
	https://github.com/CodeEditorLand/SideCar/blob/Current/Documentation/GitHub/README.md
[Sky]:
	https://github.com/CodeEditorLand/Sky/blob/Current/Documentation/GitHub/README.md
[Vine]:
	https://github.com/CodeEditorLand/Vine/blob/Current/Documentation/GitHub/README.md
[Water]: https://github.com/CodeEditorLand/Water
[Wind]:
	https://github.com/CodeEditorLand/Wind/blob/Current/Documentation/GitHub/README.md
[Worker]:
	https://github.com/CodeEditorLand/Worker/blob/Current/Documentation/GitHub/README.md
[README]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/README.md
[Architecture]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/Architecture.md
[CocoonImplementationPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/CocoonImplementationPlan.md
[CocoonImplementationSummary]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/CocoonImplementationSummary.md
[DeepDive]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/DeepDive.md
[RefactoringBatchPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/RefactoringBatchPlan.md
[RefactoringStrategy]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/RefactoringStrategy.md
[SourceRefactoringPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/SourceRefactoringPlan.md
[VsCodeValidationChecklist]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/VsCodeValidationChecklist.md
