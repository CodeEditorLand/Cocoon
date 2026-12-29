# [Cocoon][Cocoon] 🦋 - Single-Process Node Extension Host

[Cocoon][Cocoon] 🦋 is the Node.js extension-host Element of CodeEditorLand. It
hosts the vanilla VS Code extension host compiled by [Rest][Rest] ⛱️ in a single
process; it does not reimplement the `vscode` API.

Refer to [Architecture.md](./Architecture.md) for the layer map,
[DeepDive.md](./DeepDive.md) for module-level details, and
[VsCodeValidationChecklist.md](./VsCodeValidationChecklist.md) for the parity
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
  [Cocoon][Cocoon] 🦋 [Vine][Vine] 🌿 gRPC server on
  `127.0.0.1:${COCOON_GRPC_PORT || 50052}`, imports [Rest][Rest] ⛱️'s compiled
  `extensionHostProcess.js` entry, performs the `Ready`/`Initialized` handshake
  over `RPCProtocol`, and drives the extension host. The default path has no
  child spawn and no parent/child relay. `CocoonChild`, `WebWorker`, and `Stdio`
  hosting variants are selectable through `Source/Configuration/Variants.ts`;
  `HostingPlan()` chooses the runtime path.
- **Vanilla extension host.** The host is Microsoft's own compiled code, found
  through `LAND_VSCODE_OUT`, the `@codeeditorland/rest` package's
  `Target/Microsoft/VSCode/out`, or the relative [Rest][Rest] ⛱️ and Static
  application candidates. [Cocoon][Cocoon] 🦋 classifies every `MainContext`
  method (`Source/Protocol/MainContext.ts`: 6 authored `Native` bootstrap
  replies, then the [Water][Water] 💧 Emit generated
  `Configuration/Generated/MainContext.ts` rows - 89 shapes / 565 methods, every
  declared method is `Relay` by default and `Upstream` is reserved (0 rows);
  unmapped `-32601`/`Unimplemented` replies degrade to `undefined` with a
  `Passthrough` reason, and an undeclared method is an explicit `Discard` with a
  recorded reason), forwards `Relay` calls through `Source/Protocol/Relay.ts`
  `CreateRelay()` over route-aware gRPC
  `Vine.CocoonService/ProcessMountainRequest` with policy from
  `LandRoute*`/`LandTransport`, and dispatches reverse
  `cocoon:notify`/`cocoon:request` calls from Mountain/Sky onto `ExtHostContext`
  proxies through `Source/Protocol/Reverse.ts`. `Source/Protocol/Server.ts`
  serves the Cocoon-side `Vine.CocoonService` endpoints, and
  `Source/Protocol/EditorFlow.ts` mirrors editor, selection, and tab state.
  `Source/Protocol/Drive.ts` drives `ExtHostWorkspace`, `ExtHostConfiguration`,
  and `ExtHostExtensionService`.
- **Telemetry.** OTLP only, dev-opt-in. `Source/Telemetry/OTLPBridge.ts` POSTs
  one `resourceSpans` payload to `<Pipe>/v1/traces` (default
  `http://127.0.0.1:4318`) and is gated by `Emit`, `Capture`, and
  `NODE_ENV !== "production"`. OTLP is the only telemetry pipe. The telemetry
  overlay sets `Emit=false` and `Capture=false`; code fallbacks are `Emit=true`
  and `Capture=true`, and `Trace` is read from the environment (empty when
  unset). `Record` gates [Mountain][Mountain] ⛰️'s dev-log file sink, not an
  OTLP mirror.
- **Debug server.** `Source/Debug/Server.ts` binds loopback on
  `DebugServerPortCocoon` (default `9934`, `0` = ephemeral) only when
  `DebugServer` selects the [Cocoon][Cocoon] 🦋 layer; `Ready()` resolves the
  bound port and `Stop()` resolves after `close()`. `/health` exposes
  `bridge.MainContext` and `bridge.Lifecycle` (wired by
  `Source/Bootstrap/Implementation/Cocoon/Main.ts`) plus `build`.
- **Build.** [Cocoon][Cocoon] 🦋 configuration (`Source/Configuration/Route.ts`,
  `Source/Configuration/Variants.ts`, `Source/Configuration/BundlePlan.ts`)
  compiles to `Configuration/`. [Rest][Rest] ⛱️ is the compiler and bundler:
  `Rest Compile` (OXC) writes `Source/**/*.ts` to `Target/`, and `Rest Bundle`
  (Rolldown) produces the self-contained `Main`, `Child`, `Bridge`, and `Hooks`
  entries through `Configuration/BundlePlan.js`. [Cocoon][Cocoon] 🦋 keeps its
  own scripts: `Source/Run.sh` (`pnpm Run`; dev compile + watch),
  `Source/prepublishOnly.sh` (configuration, source, and content bundles), and
  `Source/Smoke.mjs` (`pnpm smoke`; variant load checks + route smokes +
  `Target/receipts/Build.json`). [Maintain][Maintain] 💪🏻 owns the
  build/update/format CLI (`Maintain Build --Profile <name>` /
  `--Variant <name>`).
- **Gates.** `pnpm run gate` = `pnpm test` (`vitest --run` over `Test/`, 20
  files / 170 tests, sequential `vitest.config.ts`) + `pnpm type-check`
  (`tsc --noEmit -p tsconfig.check.json`) + `pnpm smoke` (self-contained
  variants + R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes +
  `Target/receipts/Build.json`); standards `Cocoon-Bridge` and
  `Cocoon-Tile-Convention`.

---

## Source map 🗺️

| Path                                                  | Role                                                                                                                                                                                                                                               |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts`      | Composition root: resolves [Rest][Rest] ⛱️ output, selects hosting/transport, starts the [Vine][Vine] 🌿 gRPC server in Listen mode, wires `Protocol/*` and `Hooks/*`, imports `extensionHostProcess.js`, and installs the storage-flush exit gate |
| `Source/Bootstrap/Implementation/Cocoon/Port.ts`      | `RunPort` - shared `Ready` -> `InitData` -> `Initialized` -> `RPCProtocol` handshake over a `MessagePortLike`                                                                                                                                      |
| `Source/Bootstrap/Implementation/Cocoon/Hosting.ts`   | `HostingPlan` - runtime hosting selection (`CocoonInProcess` default, `CocoonChild`, `WebWorker`, `ServerChild`, `None`, `WASM`/unsupported)                                                                                                       |
| `Source/Bootstrap/Implementation/Cocoon/Child.ts`     | `RunChild`/`ChildEnvironment` - optional child hosting variant (`LAND_EXTHOST_CHILD=1`)                                                                                                                                                            |
| `Source/Bootstrap/Implementation/Cocoon/Worker.ts`    | `WorkerSource`/`RunWorker` - `worker_threads` hosting over MessagePort                                                                                                                                                                             |
| `Source/Bootstrap/Implementation/Cocoon/Stdio.ts`     | `StdioChildSource`/`RunStdio` - stdio-framed child hosting                                                                                                                                                                                         |
| `Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts` | Exit-code naming, termination budget, parent watch, and child terminate helpers                                                                                                                                                                    |
| `Source/Protocol/MainContext.ts`                      | `MainContext` classification (generated `Relay`/`Upstream` + authored `Native` override + `Ledger`) and handler registration                                                                                                                       |
| `Source/Protocol/Relay.ts`                            | `CreateRelay` - route-aware gRPC transport to [Mountain][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest`                                                                                                                                |
| `Source/Protocol/Reverse.ts`                          | Reverse dispatcher - `cocoon:notify`/`cocoon:request` methods mapped onto `ExtHostContext` proxies, backed by generated route tables                                                                                                               |
| `Source/Protocol/Generated/ReverseRoutes.ts`          | Generated reverse-route table (`Maintain Codegen Reverse`)                                                                                                                                                                                         |
| `Source/Protocol/Generated/ReversePolicy.ts`          | Authored reverse-route policy and derived route facts                                                                                                                                                                                              |
| `Source/Protocol/Server.ts`                           | Cocoon-side `Vine.CocoonService` HTTP/2 gRPC server (`ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, `OpenChannelFromMountain`) and ext-host frame relay                                                                  |
| `Source/Protocol/Drive.ts`                            | `Drive`/`DriveCalls`/`DeltaCalls` - initializes workspace/configuration, starts the extension host, activates events, applies extension deltas                                                                                                     |
| `Source/Protocol/EditorFlow.ts`                       | Full-state editor/selection/active-editor/tab mirror and state machine                                                                                                                                                                             |
| `Source/Protocol/InitData.ts`                         | `BuildInitData`/`NormalizeInitData`/`VerifyCommit`/`VerifyPackaging` - init payload, extension scan, explicit defaults                                                                                                                             |
| `Source/Protocol/Rest.ts`                             | `ResolveOut` - [Rest][Rest] ⛱️ output resolution                                                                                                                                                                                                   |
| `Source/Protocol/Socket.ts`                           | `PipePath`/`Listen`/`Cleanup`/`TransportPlan`/`SocketSource`/`Inherited` - IPC listener and transport selection                                                                                                                                    |
| `Source/Protocol/Handshake.ts`                        | `CreateHandshake` - `Ready` -> `Initialized` -> `RPC` state machine                                                                                                                                                                                |
| `Source/Protocol/Tiles.ts`                            | `CocoonTiles` (12 rows: 5 `DriveCalls` + 1 `DeltaCalls` + 6 `Native`), registry API, `InitDataDefaults`                                                                                                                                            |
| `Source/Protocol/ReverseDefaults.ts`                  | Buffer/`SerializableObjectWithBuffers` helpers and extension-host lifecycle/storage-flush state machine                                                                                                                                            |
| `Source/Protocol/Latency.ts`                          | `LatencyBudgets` and `Measure`                                                                                                                                                                                                                     |
| `Source/Configuration/Route.ts`                       | Route record + Vine/Mountain policy mirror (80 route rows, 39 profiles, 13 overlays, 23 [Mountain][Mountain] ⛰️ presets)                                                                                                                           |
| `Source/Configuration/Variants.ts`                    | `Variants`/`HostingVariants`/`TransportVariants` mapping and `SelectVariant`/`BundleTarget`/`HostingFor`/`TransportFor`                                                                                                                            |
| `Source/Configuration/BundlePlan.ts`                  | Bundle inputs and defines for one content variant (`Configuration/BundlePlan.js`)                                                                                                                                                                  |
| `Source/Bridge/MainContext.ts`                        | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls                                                                                                                                                                       |
| `Source/Hooks/`                                       | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS` (`none`, or a comma-separated hook list; unset/empty enables all)                                                                                                         |
| `Source/Telemetry/OTLPBridge.ts`                      | Fire-and-forget OTLP span exporter                                                                                                                                                                                                                 |
| `Source/Telemetry/Configuration.ts`                   | `Emit`/`Capture`/`Pipe` environment configuration                                                                                                                                                                                                  |
| `Source/Debug/Server.ts`                              | Loopback inspection HTTP server for the [Cocoon][Cocoon] 🦋 layer                                                                                                                                                                                  |
| `Source/Services/Dev/Log.ts`                          | Tag-filtered `[DEV:<TAG>]` logger gated by `Trace`                                                                                                                                                                                                 |
| `Source/Utility/Land/Fix/Log.ts`                      | Structured `[LandFix:<Tag>]` logger gated by `Mend`                                                                                                                                                                                                |
| `Source/Export.ts`                                    | [Cocoon][Cocoon] 🦋 export dialect and payload contract declarations scanned by [Exchange][Exchange] 🔁                                                                                                                                            |
| `Source/Run.sh`                                       | Dev compile + watch entry (`pnpm Run`)                                                                                                                                                                                                             |
| `Source/prepublishOnly.sh`                            | Builds configuration, source, and the content bundles                                                                                                                                                                                              |
| `Source/Smoke.mjs`                                    | Variant load checks, route smokes, and `Target/receipts/Build.json`                                                                                                                                                                                |
| `Configuration/Generated/MainContext.ts`              | [Water][Water] 💧 Emit generated table (89 shapes / 565 methods, 565 `Relay`, 0 `Upstream`)                                                                                                                                                        |
| `Target/Knowledge.redb#DerivedWaterEmitState`         | Typed `Tree`/`File` emit-state rows for the generated table (no JSON manifest file)                                                                                                                                                                |

---

## Boundaries 🧭

- [Mountain][Mountain] ⛰️ owns policy, state, and the health monitor. A crash in
  the hosted extension host exits the [Cocoon][Cocoon] 🦋 process;
  [Mountain][Mountain] ⛰️ restarts it.
- [Rest][Rest] ⛱️ owns the compiled VS Code tree, including
  `extensionHostProcess.js`, `RPCProtocol`, `MainContext`, and `ExtHostContext`.
- [Grove][Grove] 🌳 is the separate Rust/WASM extension host
  (`Provides: ["extension-host"]`, Wasmtime capability sandbox). It is not a
  store and does not replace [Cocoon][Cocoon] 🦋's Node host for npm-based
  extensions.
- The [Vine][Vine] 🌿 gRPC contract between [Mountain][Mountain] ⛰️ and
  [Cocoon][Cocoon] 🦋 is loopback-only and token-authenticated; outbound Relay
  follows the route policy and is optionally TLS-wrapped. [Cocoon][Cocoon] 🦋's
  inbound `Vine.CocoonService` server is cleartext HTTP/2 on loopback with the
  `x-vine-auth-token` check.
- [Maintain][Maintain] 💪🏻 owns the build, update, and format CLI.
  [Cocoon][Cocoon] 🦋 keeps its own `Source/Run.sh`, `Source/prepublishOnly.sh`,
  and `Source/Smoke.mjs` scripts.

---

## Documentation 📚

| Document                                                           | Description                                                                                                |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| [Architecture.md](./Architecture.md)                               | Layer map, startup sequence, protocol boundaries, telemetry, debug server, and build flow                  |
| [DeepDive.md](./DeepDive.md)                                       | Module-level contracts, state machines, and limits                                                         |
| [VsCodeValidationChecklist.md](./VsCodeValidationChecklist.md)     | Parity checklist for hosting the vanilla VS Code extension host                                            |
| [CocoonImplementationPlan.md](./CocoonImplementationPlan.md)       | Implementation plan for synchronizing [Cocoon][Cocoon] 🦋 with [Wind][Wind] 🍃 and [Mountain][Mountain] ⛰️ |
| [CocoonImplementationSummary.md](./CocoonImplementationSummary.md) | Architecture reference and module-by-module summary of the extension host                                  |
| [RefactoringBatchPlan.md](./RefactoringBatchPlan.md)               | Batch refactoring plan with reconciliation against the current source tree                                 |
| [RefactoringStrategy.md](./RefactoringStrategy.md)                 | Batch file-separation and standardization strategy for `Source/`                                           |
| [SourceRefactoringPlan.md](./SourceRefactoringPlan.md)             | Module-boundary reference and outstanding refactoring outcomes for `Source/`                               |

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)

---

## Reference Links 🔗

[Air]: https://GitHub.Com/CodeEditorLand/Air
[Cache]: https://GitHub.Com/CodeEditorLand/Cache
[Cocoon]: https://GitHub.Com/CodeEditorLand/Cocoon
[Common]: https://GitHub.Com/CodeEditorLand/Common
[Echo]: https://GitHub.Com/CodeEditorLand/Echo
[Editor]: https://GitHub.Com/DependencyCodeEditorLand/Editor
[Exchange]: https://GitHub.Com/CodeEditorLand/Exchange
[Grove]: https://GitHub.Com/CodeEditorLand/Grove
[Land]: https://GitHub.Com/CodeEditorLand/Land
[Maintain]: https://GitHub.Com/CodeEditorLand/Maintain
[Mist]: https://GitHub.Com/CodeEditorLand/Mist
[Mountain]: https://GitHub.Com/CodeEditorLand/Mountain
[Rest]: https://GitHub.Com/CodeEditorLand/Rest
[SideCar]: https://GitHub.Com/CodeEditorLand/SideCar
[Sky]: https://GitHub.Com/CodeEditorLand/Sky
[Vine]: https://GitHub.Com/CodeEditorLand/Vine
[Water]: https://GitHub.Com/CodeEditorLand/Water
[Wind]: https://GitHub.Com/CodeEditorLand/Wind
[Worker]: https://GitHub.Com/CodeEditorLand/Worker
