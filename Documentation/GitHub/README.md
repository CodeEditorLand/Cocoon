# Cocoon - Single-Process Node Extension Host

Cocoon is the Node.js extension-host Element of CodeEditorLand. It hosts the
vanilla VS Code extension host compiled by
[Rest](https://github.com/CodeEditorLand/Rest) in a single process; it does not
reimplement the `vscode` API.

Refer to [Architecture.md](./Architecture.md) for the layer map and
[DeepDive.md](./DeepDive.md) for module-level details.

## Current shape

- **Single process.** `Source/Bootstrap/Implementation/Cocoon/Main.ts` owns a
  named pipe/socket, imports `vs/workbench/api/node/extensionHostProcess.js`
  from Rest's compiled tree, performs the `Ready`/`Initialized` handshake, and
  drives the extension host over `RPCProtocol`. There is no child spawn and no
  parent/child relay.
- **Vanilla extension host.** The host is Microsoft's own compiled code, found
  through `LAND_VSCODE_OUT`, the `@codeeditorland/rest` package, or relative
  `Rest/Target/Microsoft/VSCode/out` paths. Cocoon classifies every
  `MainContext` method (`Source/Protocol/MainContext.ts`: 6 `Native` bootstrap
  replies as an authored override, then the Water Emit generated
  `Configuration/Generated/MainContext.ts` row kind - every declared method is
  `Relay` by default (`Upstream` reserved; evidence is observed when Water
  `Harness/Events.json` records the pair, else `Rest:extHost.protocol`),
  forwarded to Mountain through `Source/Protocol/Relay.ts` `CreateRelay()` over
  route-aware gRPC `Vine.CocoonService/ProcessMountainRequest` with policy from
  `LandRoute*`/`LandTransport`; unmapped `-32601`/`Unimplemented` replies
  degrade to `undefined` with a `Passthrough` reason - and explicit `Discard`
  with a recorded reason for an undeclared method) and calls `ExtHostContext`
  proxies (`ExtHostWorkspace`, `ExtHostConfiguration`,
  `ExtHostExtensionService`) through `Source/Protocol/Drive.ts`.
- **Telemetry.** OTLP only, dev-opt-in. `Source/Telemetry/OTLPBridge.ts` POSTs
  one `resourceSpans` payload to `<Pipe>/v1/traces` (default
  `http://127.0.0.1:4318`) and is gated by `Emit`, `Capture`, and
  `NODE_ENV !== "production"`. PostHog is decommissioned.
- **Debug server.** `Source/Debug/Server.ts` binds loopback on
  `DebugServerPortCocoon` (default `9934`, `0` = ephemeral) only when
  `DebugServer` selects the Cocoon layer; `Ready()` resolves the bound port and
  `Stop()` resolves after `close()`. Ports are configurable, and `/health`
  exposes the `MainContext` ledger at `bridge.MainContext` when wired by
  `Main.ts`.
- **Build.** ESBuild configs live under `Source/Configuration/ESBuild`. The
  shell scripts are `Source/prepublishOnly.sh` (variant build) and
  `Source/Smoke.mjs` (`pnpm smoke`: self-contained variant/route smoke +
  `Target/receipts/Build.json`); `pnpm Run` maps to Maintain's build command,
  not a shell script.
- **Gates.** `pnpm run gate` = `pnpm test` (`vitest --run`, 15 files / 100
  tests, sequential `vitest.config.ts`) + `pnpm type-check`
  (`tsc --noEmit -p tsconfig.check.json`) + `pnpm smoke` (self-contained
  variants + R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes +
  `Target/receipts/Build.json`); standards `Cocoon-Bridge` and
  `Cocoon-Tile-Convention`.

## Source map

| Path                                                | Role                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts`    | Composition root: wires `Protocol/*` boundaries and `Debug/Server`; imports `extensionHostProcess.js`                                                                                                                                                                                                                 |
| `Source/Protocol/MainContext.ts`                    | `MainContext` classification (generated `Relay`/`Upstream` + authored `Native` override + `Ledger`) and handler registration                                                                                                                                                                                          |
| `Source/Protocol/Relay.ts`                          | `CreateRelay` - route-aware gRPC transport to Mountain's `Vine.CocoonService/ProcessMountainRequest`                                                                                                                                                                                                                  |
| `Source/Protocol/Reverse.ts`                        | Reverse dispatcher - `cocoon:notify`/`cocoon:request` methods mapped onto `ExtHostContext` proxies (`webview.*`, `progress.cancel`, configuration/workspace/extension notifications, the language-id, syntax-highlighting and secret callbacks and the auth/MCP, notebook serializer/status-bar and LM buffer routes) |
| `Source/Configuration/Route.ts`                     | Route record + Vine/Mountain `Route.rs` policy mirror (75 `ROUTES` rows, 37 `PROFILES`, 13 `OVERLAYS`, `LandProfile`, Mountain presets + branches)                                                                                                                                                                    |
| `Source/Configuration/Variants.ts`                  | `Variants`/`HostingVariants`/`TransportVariants` mapping + `SelectVariant`/`BundleTarget`                                                                                                                                                                                                                             |
| `Source/Bridge/MainContext.ts`                      | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls                                                                                                                                                                                                                                          |
| `Source/Bootstrap/Implementation/Cocoon/Child.ts`   | `RunChild`/`ChildEnvironment` - `LAND_EXTHOST_CHILD=1` extension-host child                                                                                                                                                                                                                                           |
| `Source/Bootstrap/Implementation/Cocoon/Hosting.ts` | `HostingPlan` - runtime hosting selection (InProcess/Child/Worker/External/None/Unsupported)                                                                                                                                                                                                                          |
| `Source/Bootstrap/Implementation/Cocoon/Port.ts`    | `RunPort` - Ready/Initialized/`RPCProtocol` handshake over `MessagePortLike`                                                                                                                                                                                                                                          |
| `Source/Bootstrap/Implementation/Cocoon/Worker.ts`  | `WorkerSource`/`RunWorker` - worker_threads hosting + MessagePort transfer                                                                                                                                                                                                                                            |
| `Source/Bootstrap/Implementation/Cocoon/Stdio.ts`   | `StdioChildSource`/`RunStdio` - stdio-framed child hosting                                                                                                                                                                                                                                                            |
| `Source/Protocol/Socket.ts`                         | `TransportPlan`/`SocketSource`/`Inherited` - Pipe/Bridge/InheritedSocket selection + listener                                                                                                                                                                                                                         |
| `Source/Hooks/`                                     | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS`                                                                                                                                                                                                                                              |
| `Source/Protocol/Rest.ts`                           | `ResolveOut` - Rest output resolution                                                                                                                                                                                                                                                                                 |
| `Source/Protocol/InitData.ts`                       | `BuildInitData` - init payload, extension scan, explicit defaults                                                                                                                                                                                                                                                     |
| `Source/Protocol/Socket.ts`                         | `PipePath`/`Listen`/`Cleanup` - IPC listener lifecycle                                                                                                                                                                                                                                                                |
| `Source/Protocol/Handshake.ts`                      | `CreateHandshake` - `Ready` -> `Initialized` -> RPC state machine                                                                                                                                                                                                                                                     |
| `Source/Protocol/Drive.ts`                          | `DriveCalls` + `Drive` - `ExtHostContext` drive calls                                                                                                                                                                                                                                                                 |
| `Source/Protocol/Tiles.ts`                          | `CocoonTiles` registry (`Known`/`Handle`/`Evidence_Of`/`Evidence_Errors`/`Path_Errors`) + `InitDataDefaults`                                                                                                                                                                                                          |
| `Source/Telemetry/OTLPBridge.ts`                    | Fire-and-forget OTLP span exporter                                                                                                                                                                                                                                                                                    |
| `Source/Telemetry/Configuration.ts`                 | `Emit`/`Capture`/`Pipe` environment configuration                                                                                                                                                                                                                                                                     |
| `Source/Debug/Server.ts`                            | Loopback inspection HTTP server for the Cocoon layer                                                                                                                                                                                                                                                                  |
| `Source/Services/Dev/Log.ts`                        | Tag-filtered `[DEV:<TAG>]` logger gated by `Trace`                                                                                                                                                                                                                                                                    |
| `Source/Utility/Land/Fix/Log.ts`                    | Structured `[LandFix:<Tag>]` logger gated by `Mend`                                                                                                                                                                                                                                                                   |
| `Source/Configuration/ESBuild/**`                   | Build configuration (Base, Bootstrap, Compile, Target)                                                                                                                                                                                                                                                                |
| `Source/ESBuild.ts`, `Source/ESBuild.js`            | Shared build options and emitted companion                                                                                                                                                                                                                                                                            |
| `Source/prepublishOnly.sh`                          | Builds configuration, source, and the self-contained Bootstrap bundle                                                                                                                                                                                                                                                 |

## Boundaries

- Mountain owns policy, state, and the health monitor. A crash in the hosted
  extension host exits the Cocoon process; Mountain restarts it.
- Rest owns the compiled VS Code tree, including `extensionHostProcess.js`,
  `RPCProtocol`, `MainContext`, and `ExtHostContext`.
- Grove is the separate Rust/WASM extension host
  (`Provides: ["extension-host"]`, Wasmtime capability sandbox). It is not a
  store and does not replace Cocoon's Node host for npm-based extensions.
- The Vine gRPC contract between Mountain and Cocoon is loopback-only,
  token-authenticated, and optionally TLS-wrapped.

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)
