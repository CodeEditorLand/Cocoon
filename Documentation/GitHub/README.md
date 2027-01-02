# [Cocoon][Cocoon] 🦋 - Single-Process Node Extension Host

[`Cocoon`][Cocoon] 🦋 is the Node.js extension-host Element of CodeEditorLand.
It hosts the vanilla VS Code extension host compiled by [`Rest`][Rest] ⛱️ in a
single process; it does not reimplement the `vscode` API.

Refer to [Architecture.md][Architecture] for the layer map,
[DeepDive.md][DeepDive] for module-level details, and
[VsCodeValidationChecklist.md][VsCodeValidationChecklist] for the parity
checklist.

---

## Table of Contents 📑

1. [Current shape](#current-shape)
2. [Source map](#source-map)
3. [Boundaries](#boundaries)
4. [Documentation](#documentation)

---

## Current shape 🧱

- **Single process (default).** `Source/Bootstrap/Implementation/Cocoon/Main.ts`
  is the composition root. On the default `CocoonInProcess` route it owns a
  named pipe/socket (or an inherited socket); in Listen mode it starts the
  [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server on
  `127.0.0.1:${COCOON_GRPC_PORT || 50052}`, imports [`Rest`][Rest] ⛱️'s compiled
  `extensionHostProcess.js` entry, performs the `Ready`/`Initialized` handshake
  over `RPCProtocol`, and drives the extension host. The default path has no
  child spawn and no parent/child relay. `CocoonChild`, `WebWorker`, and `Stdio`
  hosting variants are selectable through `Source/Configuration/Variants.ts`;
  `HostingPlan()` chooses the runtime path.
- **Vanilla extension host.** The host is Microsoft's own compiled code, found
  through `LAND_VSCODE_OUT`, the `@codeeditorland/rest` package's
  `Target/Microsoft/VSCode/out`, or the relative [`Rest`][Rest] ⛱️ and Static
  application candidates. [`Cocoon`][Cocoon] 🦋 classifies every `MainContext`
  method (`Source/Protocol/MainContext.ts`: 6 authored `Native` bootstrap
  replies, then the Maintain Codegen MainThreadProtocol generated
  `Source/Protocol/Generated/MainThreadProtocol.ts` rows - 89 shape rows over 86
  shapes and 565 methods, every declared method is `Relay` by default and
  `Upstream` is reserved (0 rows); unmapped `-32601`/`Unimplemented` replies
  degrade to `undefined` with a `Passthrough` reason, and an undeclared method
  is an explicit `Discard` with a recorded reason). Reply routing in
  `Source/Protocol/Reply.ts` chooses whether a route answers, refuses with a
  typed `NoRendererSink` error, or forwards to [`Mountain`][Mountain] ⛰️.
  Declared `Relay` calls are forwarded through `Source/Protocol/Relay.ts`
  `CreateRelay()` over route-aware gRPC
  `Vine.CocoonService/ProcessMountainRequest` with policy from
  `LandRoute*`/`LandTransport`. Reverse `cocoon:notify`/`cocoon:request` calls
  from Mountain/Sky onto `ExtHostContext` proxies through
  `Source/Protocol/Reverse.ts`. `Source/Protocol/Server.ts` serves the
  Cocoon-side `Vine.CocoonService` endpoints, and
  `Source/Protocol/EditorFlow.ts` mirrors editor, selection, and tab state.
  `Source/Protocol/Drive.ts` drives `ExtHostWorkspace`, `ExtHostConfiguration`,
  and `ExtHostExtensionService`.
- **Telemetry.** OTLP only, dev-opt-in. `Source/Telemetry/OTLPBridge.ts` POSTs
  one `resourceSpans` payload to `<Pipe>/v1/traces` (default
  `http://127.0.0.1:4318`) and is gated by `Emit`, `Capture`, and
  `NODE_ENV !== "production"`. OTLP is the only telemetry pipe. The telemetry
  overlay sets `Emit=false` and `Capture=false`; code fallbacks are `Emit=true`
  and `Capture=true`, and `Trace` is read from the environment (empty when
  unset). `Record` gates [`Mountain`][Mountain] ⛰️'s dev-log file sink, not an
  OTLP mirror.
- **Debug server.** `Source/Debug/Server.ts` binds loopback on
  `DebugServerPortCocoon` (default `9934`, `0` = ephemeral) only when
  `DebugServer` selects the [`Cocoon`][Cocoon] 🦋 layer; `Ready()` resolves the
  bound port and `Stop()` resolves after `close()`. `/health` exposes
  `bridge.MainContext`, `bridge.Lifecycle`, and `bridge.ReplyRouting` (wired by
  `Source/Bootstrap/Implementation/Cocoon/Main.ts`) plus `build`.
- **Build.** [`Cocoon`][Cocoon] 🦋 configuration
  (`Source/Configuration/Route.ts`, `Source/Configuration/Variants.ts`,
  `Source/Configuration/BundlePlan.ts`) compiles to `Configuration/`.
  [`Rest`][Rest] ⛱️ is the compiler and bundler: `Rest Compile` (OXC) writes
  `Source/**/*.ts` to `Target/`, and `Rest Bundle` (Rolldown) produces the
  self-contained `Main`, `Child`, `Bridge`, and `Hooks` entries through
  `Configuration/BundlePlan.js`. [`Cocoon`][Cocoon] 🦋 keeps its own scripts:
  `Source/Run.sh` (`pnpm Run`; dev compile + watch), `Source/prepublishOnly.sh`
  (configuration, source, and content bundles), and `Source/Smoke.mjs`
  (`pnpm smoke`; variant load checks + route smokes +
  `Target/receipts/Build.json`). [`Maintain`][Maintain] 💪🏻 owns the
  build/update/format CLI (`Maintain Build --Profile <name>` /
  `--Variant <name>`).
- **Gates.** `pnpm run gate` = `pnpm test` (`vitest --run` over
  `Test/**/*.test.ts`, 46 test files across `Test/` and `Test/Protocol/`,
  sequential `vitest.config.ts`)
    - `pnpm type-check` (`tsc --noEmit -p tsconfig.check.json`, covering
      `Source`) + `pnpm smoke` (self-contained variants +
      R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes +
      `Target/receipts/Build.json`); `pnpm run test:protocol` runs the focused
      `Test/Protocol` suite; standards `Cocoon-Bridge` and
      `Cocoon-Tile-Convention`.

---

## Source map 🗺️

| Path                                                  | Role                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts`      | Composition root: resolves [`Rest`][Rest] ⛱️ output, selects hosting/transport, starts the [`Vine`][Vine] 🌿 gRPC server in Listen mode, wires `Protocol/*` and `Hooks/*`, imports `extensionHostProcess.js`, and installs the storage-flush exit gate |
| `Source/Bootstrap/Implementation/Cocoon/Port.ts`      | `RunPort` - shared `Ready` -> `InitData` -> `Initialized` -> `RPCProtocol` handshake over a `MessagePortLike`                                                                                                                                          |
| `Source/Bootstrap/Implementation/Cocoon/Hosting.ts`   | `HostingPlan` - runtime hosting selection (`CocoonInProcess` default, `CocoonChild`, `WebWorker`, `ServerChild`, `None`, `WASM`/unsupported)                                                                                                           |
| `Source/Bootstrap/Implementation/Cocoon/Child.ts`     | `RunChild`/`ChildEnvironment` - optional child hosting variant (`LAND_EXTHOST_CHILD=1`)                                                                                                                                                                |
| `Source/Bootstrap/Implementation/Cocoon/Worker.ts`    | `WorkerSource`/`RunWorker` - `worker_threads` hosting over MessagePort                                                                                                                                                                                 |
| `Source/Bootstrap/Implementation/Cocoon/Stdio.ts`     | `StdioChildSource`/`RunStdio` - stdio-framed child hosting                                                                                                                                                                                             |
| `Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts` | Exit-code naming, termination budget, parent watch, and child terminate helpers                                                                                                                                                                        |
| `Source/Protocol/MainContext.ts`                      | `MainContext` classification (generated `Relay`/`Upstream` rows + authored `Native` override + `Ledger`), reply disposition, and handler registration                                                                                                  |
| `Source/Protocol/MainContext/Inventory.ts`            | Derived method/shape inventory projected from `MainThreadProtocol.ts` (counts, lookups, canonical digest)                                                                                                                                              |
| `Source/Protocol/Reply.ts`                            | Typed reply routing: `ResolveReplyDisposition`, `ReplyEnvelope`, renderer-reply tracking, and ext-host frame routing                                                                                                                                   |
| `Source/Protocol/Ownership/`                          | Generated-contract ownership projections (`SurfaceDescriptorOwnership`, `ExtHostFrameOwnership`, `MainThreadEffect`)                                                                                                                                   |
| `Source/Protocol/Validation/`                         | Raw ext-host frame validation, encoding and quarantine (`ValidateExtHostFrame`, `EncodeExtHostFrame`)                                                                                                                                                  |
| `Source/Protocol/RunLog.ts`                           | Run-scoped extension-host log segmentation (`PrepareRunLog`, `InstallRunScopedExtensionHostLog`)                                                                                                                                                       |
| `Source/Protocol/Relay.ts`                            | `CreateRelay` - route-aware gRPC transport to [`Mountain`][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest`                                                                                                                                  |
| `Source/Protocol/Reverse.ts`                          | Reverse dispatcher - `cocoon:notify`/`cocoon:request` methods mapped onto `ExtHostContext` proxies, backed by generated route tables                                                                                                                   |
| `Source/Protocol/Generated/ReverseRoutes.ts`          | Generated reverse-route table (`Maintain Codegen Reverse`)                                                                                                                                                                                             |
| `Source/Protocol/Generated/ReversePolicy.ts`          | Authored reverse-route policy and derived route facts                                                                                                                                                                                                  |
| `Source/Protocol/Generated/ReverseProtocol.ts`        | Generated reverse protocol proxies and shapes (`Maintain Codegen Reverse`)                                                                                                                                                                             |
| `Source/Protocol/Generated/ReverseAdapters.ts`        | Generated transparent marshalling rows (`Maintain Codegen Reverse`)                                                                                                                                                                                    |
| `Source/Protocol/Server.ts`                           | Cocoon-side `Vine.CocoonService` HTTP/2 gRPC server (`ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, `OpenChannelFromMountain`) and ext-host frame relay                                                                      |
| `Source/Protocol/Drive.ts`                            | `Drive`/`DriveCalls`/`DeltaCalls` - initializes workspace/configuration, starts the extension host, activates events, applies extension deltas                                                                                                         |
| `Source/Protocol/EditorFlow.ts`                       | Full-state editor/selection/active-editor/tab mirror and state machine                                                                                                                                                                                 |
| `Source/Protocol/InitData.ts`                         | `BuildInitData`/`NormalizeInitData`/`VerifyCommit`/`VerifyPackaging` - init payload, extension scan, explicit defaults                                                                                                                                 |
| `Source/Protocol/Rest.ts`                             | `ResolveOut` - [`Rest`][Rest] ⛱️ output resolution                                                                                                                                                                                                     |
| `Source/Protocol/Socket.ts`                           | `PipePath`/`Listen`/`Cleanup`/`TransportPlan`/`SocketSource`/`Inherited` - IPC listener and transport selection                                                                                                                                        |
| `Source/Protocol/Handshake.ts`                        | `CreateHandshake` - `Ready` -> `Initialized` -> `RPC` state machine                                                                                                                                                                                    |
| `Source/Protocol/Tiles.ts`                            | `CocoonTiles` (12 rows: 5 `DriveCalls` + 1 `DeltaCalls` + 6 `Native`), registry API, `InitDataDefaults`                                                                                                                                                |
| `Source/Protocol/ReverseDefaults.ts`                  | Buffer/`SerializableObjectWithBuffers` helpers and extension-host lifecycle/storage-flush state machine                                                                                                                                                |
| `Source/Protocol/Latency.ts`                          | `LatencyBudgets` and `Measure`                                                                                                                                                                                                                         |
| `Source/Configuration/Route.ts`                       | Route record + Vine/Mountain policy mirror (87 route policy rows, 47 profile presets, 17 overlays, 23 Mountain presets)                                                                                                                                |
| `Source/Configuration/Variants.ts`                    | `Variants`/`HostingVariants`/`TransportVariants` mapping and `SelectVariant`/`BundleTarget`/`HostingFor`/`TransportFor`                                                                                                                                |
| `Source/Configuration/BundlePlan.ts`                  | Bundle inputs and defines for one content variant (`Configuration/BundlePlan.js`)                                                                                                                                                                      |
| `Source/Bridge/MainContext.ts`                        | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls                                                                                                                                                                           |
| `Source/Command.ts` + `Source/Command/`               | Typed no-renderer-sink command route policy rows (`ResolveCommandRoutePolicy`, `NoRendererSinkRouteOf`)                                                                                                                                                |
| `Source/Hooks/`                                       | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS` (`none`, or a comma-separated hook list; unset/empty enables all)                                                                                                             |
| `Source/Telemetry/OTLPBridge.ts`                      | Fire-and-forget OTLP span exporter                                                                                                                                                                                                                     |
| `Source/Telemetry/Configuration.ts`                   | `Emit`/`Capture`/`Pipe` environment configuration                                                                                                                                                                                                      |
| `Source/Debug/Server.ts`                              | Loopback inspection HTTP server for the [`Cocoon`][Cocoon] 🦋 layer                                                                                                                                                                                    |
| `Source/Services/Dev/Log.ts`                          | Tag-filtered `[DEV:<TAG>]` logger gated by `Trace`                                                                                                                                                                                                     |
| `Source/Utility/Land/Fix/Log.ts`                      | Structured `[LandFix:<Tag>]` logger gated by `Mend`                                                                                                                                                                                                    |
| `Source/Export.ts`                                    | [`Cocoon`][Cocoon] 🦋 export dialect and payload contract declarations scanned by [`Exchange`][Exchange] 🔁                                                                                                                                            |
| `Source/Run.sh`                                       | Dev compile + watch entry (`pnpm Run`)                                                                                                                                                                                                                 |
| `Source/prepublishOnly.sh`                            | Builds configuration, source, and the content bundles                                                                                                                                                                                                  |
| `Source/Smoke.mjs`                                    | Variant load checks, route smokes, and `Target/receipts/Build.json`                                                                                                                                                                                    |
| `Source/Protocol/Generated/MainThreadProtocol.ts`     | Maintain Codegen MainThreadProtocol table (565 method rows, 89 shape rows over 86 shapes, canonical digest)                                                                                                                                            |
| `Test/`                                               | Vitest gates (`Test/**/*.test.ts`, 46 files plus fixtures and support)                                                                                                                                                                                 |
| `vitest.config.ts`                                    | Sequential test runner, 15 s timeouts                                                                                                                                                                                                                  |
| `tsconfig.check.json`                                 | Type-check project (`Source`)                                                                                                                                                                                                                          |

---

## Boundaries 🧭

- [`Mountain`][Mountain] ⛰️ owns policy, state, and the health monitor. A crash
  in the hosted extension host exits the [`Cocoon`][Cocoon] 🦋 process;
  [`Mountain`][Mountain] ⛰️ restarts it.
- [`Rest`][Rest] ⛱️ owns the compiled VS Code tree, including
  `extensionHostProcess.js`, `RPCProtocol`, `MainContext`, and `ExtHostContext`.
- [`Grove`][Grove] 🌳 is the separate Rust/WASM extension host
  (`Provides: ["extension-host"]`, Wasmtime capability sandbox). It is not a
  store and does not replace [`Cocoon`][Cocoon] 🦋's Node host for npm-based
  extensions.
- The [`Vine`][Vine] 🌿 gRPC contract between [`Mountain`][Mountain] ⛰️ and
  [`Cocoon`][Cocoon] 🦋 is loopback-only and token-authenticated; outbound Relay
  follows the route policy and is optionally TLS-wrapped.
  [`Cocoon`][Cocoon] 🦋's inbound `Vine.CocoonService` server is cleartext
  HTTP/2 on loopback with the `x-vine-auth-token` check.
- [`Maintain`][Maintain] 💪🏻 owns the build, update, and format CLI.
  [`Cocoon`][Cocoon] 🦋 keeps its own `Source/Run.sh`,
  `Source/prepublishOnly.sh`, and `Source/Smoke.mjs` scripts.

---

## Documentation 📚

| Document                                                      | Description                                                                                                                                                                              |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Architecture.md][Architecture]                               | Layer map, startup sequence, protocol boundaries, telemetry, debug server, and build flow                                                                                                |
| [DeepDive.md][DeepDive]                                       | Module-level contracts, state machines, and limits                                                                                                                                       |
| [VsCodeValidationChecklist.md][VsCodeValidationChecklist]     | Parity checklist for hosting the vanilla VS Code extension host                                                                                                                          |
| [CocoonImplementationPlan.md][CocoonImplementationPlan]       | Historical integration reference for the [`Wind`][Wind] 🍃 and [`Mountain`][Mountain] ⛰️ boundary; [Architecture.md][Architecture] and [DeepDive.md][DeepDive] are the current authority |
| [CocoonImplementationSummary.md][CocoonImplementationSummary] | Subsystem map and capabilities of the current implementation                                                                                                                             |
| [RefactoringBatchPlan.md][RefactoringBatchPlan]               | Ownership batches and change boundaries for a refactor                                                                                                                                   |
| [RefactoringStrategy.md][RefactoringStrategy]                 | Source conventions: file, naming, and ownership rules for `Source/` and `Test/`                                                                                                          |
| [SourceRefactoringPlan.md][SourceRefactoringPlan]             | Module map and data flow for `Source/`                                                                                                                                                   |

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
