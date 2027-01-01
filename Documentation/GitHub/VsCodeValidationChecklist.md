# VS Code Source Validation Checklist for [Cocoon][Cocoon] 🦋

This checklist validates that [`Cocoon`][Cocoon] 🦋 hosts the vanilla VS Code
extension host compiled by [`Rest`][Rest] ⛱️. [`Cocoon`][Cocoon] 🦋 is not a
reimplementation of the `vscode` API; the API surface comes from Microsoft's
compiled code.

---

## Table of Contents 📑

1. [Validation Methodology](#validation-methodology)
2. [Hosted Entry Point](#hosted-entry-point)
3. [Handshake](#handshake)
4. [MainContext and ExtHostContext](#maincontext-and-exthostcontext)
5. [Init Data](#init-data)
6. [Telemetry](#telemetry)
7. [Debug Server](#debug-server)
8. [Build](#build)
9. [Boundaries](#boundaries)
10. [Related Documentation](#related-documentation)

---

## Validation Methodology ✅

### Sources Compared

| Side                         | What was read                                                                  | Where it lives                                                               |
| ---------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| [`Cocoon`][Cocoon] 🦋 Source | Bootstrap, protocol boundaries, telemetry, debug, logging, build configuration | [Source](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source)       |
| VS Code Source               | Compiled extension host, `RPCProtocol`, `MainContext`, `ExtHostContext`        | [`Rest`][Rest] ⛱️'s compiled tree (`Target/Microsoft/VSCode/out`)            |
| [`Vine`][Vine] 🌿 protocol   | gRPC contract between [`Mountain`][Mountain] ⛰️ and [`Cocoon`][Cocoon] 🦋      | [Vine](https://github.com/CodeEditorLand/Vine/blob/Current/Proto/Vine.proto) |

**Validation focus:** the hosted entry point resolves, the handshake completes,
the RPC context is wired, and no local `vscode` API implementation is present.

---

## Hosted Entry Point 🚀

| Check                             | [`Cocoon`][Cocoon] 🦋 implementation                                                                                                             | Status |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Resolve [`Rest`][Rest] ⛱️ output  | `ResolveOut()` checks `LAND_VSCODE_OUT`, the `@codeeditorland/rest` package's `Target/Microsoft/VSCode/out`, and relative Rest/Static candidates | ✅     |
| Require `extensionHostProcess.js` | Throws `Rest output not found; set LAND_VSCODE_OUT` when no candidate contains the compiled entry                                                | ✅     |
| Single process (default)          | Default `CocoonInProcess`: the same process owns the pipe/socket and imports the host in-process                                                 | ✅     |
| No default child spawn            | No `--child` respawn or parent/child relay on the default path; `CocoonChild`, `WebWorker`, and `Stdio` are opt-in hosting variants              | ✅     |
| Hosting selection                 | `HostingPlan()` selects `CocoonInProcess` (default), `CocoonChild`, `WebWorker`, `ServerChild` (External), `None`, or throws for `WASM`/unknown  | ✅     |
| Transport selection               | `TransportPlan()` selects `Pipe`/`Bridge`/`InheritedSocket`/`MessagePort`/`Stdio` from `Source/Configuration/Variants.ts`                        | ✅     |

```ts
// Source/Bootstrap/Implementation/Cocoon/Main.ts
process.env["LAND_VSCODE_OUT"] = Out;
process.env["VSCODE_EXTHOST_IPC_HOOK"] = Pipe;
process.env["VSCODE_PARENT_PID"] = String(process.pid);
(globalThis as any)._VSCODE_FILE_ROOT = Out;
InstallExitGate();
await import(
	pathToFileURL(
		path.join(Out, "vs/workbench/api/node/extensionHostProcess.js"),
	).href
);
```

---

## Handshake 🤝

| Check                               | [`Cocoon`][Cocoon] 🦋 implementation                                                                                              | Status |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Listen before import                | `Source/Protocol/Socket.ts` `PipePath`/`Listen` (named pipe or Unix socket); `TransportPlan` selects the transport                | ✅     |
| Wait for `Ready`                    | `Source/Protocol/Handshake.ts` `CreateHandshake` (`IsReady`) driven by `Source/Bootstrap/Implementation/Cocoon/Port.ts` `RunPort` | ✅     |
| Send init data                      | `RunPort` `SendInitData` hook (`Protocol.send(VSBuffer.fromString(...))`)                                                         | ✅     |
| Wait for `Initialized`              | `CreateHandshake` (`IsInitialized`)                                                                                               | ✅     |
| Create RPC                          | `RunPort` `StartRPC` hook (`new RPCProtocol(MessagePassing, null)`) then `Start(RPC, MainContext, ExtHostContext)`                | ✅     |
| Start [`Vine`][Vine] 🌿 gRPC server | `Source/Protocol/Server.ts` `Start()` binds `127.0.0.1:${COCOON_GRPC_PORT \| 50052}` in listen mode; `Stop()` runs in cleanup       | ✅     |
| Cleanup on signals                  | `SIGINT`/`SIGTERM` run `Source/Protocol/Socket.ts` `Cleanup` and `StopServer()` (destroy sockets, close server, remove socket)    | ✅     |

---

## MainContext and ExtHostContext 🔌

| Check                              | [`Cocoon`][Cocoon] 🦋 implementation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Status |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Register every `MainContext` entry | `RegisterMainContext(RPC, MainContext, Ledger)` through `Source/Bridge/MainContext.ts` `RegisterBridge` (`Source/Protocol/MainContext.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                          | ✅     |
| `$getInitialState`                 | Forwards through the Relay hook to [`Mountain`][Mountain] ⛰️'s `getInitialState` route and returns the recorded `{ isActive, isFocused }`; falls back to `{ isActive: true, isFocused: true }` only when no hook is registered, the route is unmapped, or the reply is not an object                                                                                                                                                                                                                                                                                | ✅     |
| `$getTools` / `$getCommands`       | Forward through the Relay hook to [`Mountain`][Mountain] ⛰️'s `getTools`/`getCommands` routes; return `[]` only when no hook is registered or the route is unmapped. `$getTools` records are normalized to the ext-host `id`/`modelDescription` DTO shape                                                                                                                                                                                                                                                                                                           | ✅     |
| `$getExtension`                    | Answers from the extension snapshot seeded by `Drive` (`ExtensionDescriptionOf`), or `null` when the id is not installed                                                                                                                                                                                                                                                                                                                                                                                                                                            | ✅     |
| `$asBrowserUri`                    | Echoes its argument                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | ✅     |
| `$logExtensionHostMessage`         | Prints `[exthost:console]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | ✅     |
| Other declared handlers            | Generated `Source/Protocol/Generated/MainThreadProtocol.ts` rows (89 shape rows over 86 shapes / 565 methods, 565 `Relay`, 0 `Upstream`): forward through `Source/Protocol/Relay.ts` to [`Mountain`][Mountain] ⛰️ `Vine.CocoonService/ProcessMountainRequest` with `x-vine-auth-token`; failures record `Cocoon:MainContext:Relay:Failed:` and propagate, except `-32601`/`Unimplemented`/`Method ... not found`, which record `Cocoon:MainContext:Relay:Passthrough:` and resolve `undefined`; undeclared methods are `Discard` with `Cocoon:MainContext:Unknown:` | ✅     |
| Drive workspace                    | `Source/Protocol/Drive.ts` `DriveCalls` -> `ExtHostWorkspace.$initializeWorkspace(InitData.workspace ?? null, 1, true)`; [`Mountain`][Mountain] ⛰️ supplies folders through `LAND_INIT_DATA_FILE`                                                                                                                                                                                                                                                                                                                                                                   | ✅     |
| Drive configuration                | `ExtHostConfiguration.$initializeConfiguration(ConfigurationData(InitData))` and initial `$acceptConfigurationChanged`; `InitData.landConfiguration` is normalized when supplied                                                                                                                                                                                                                                                                                                                                                                                    | ✅     |
| Start extension host               | `ExtHostExtensionService.$startExtensionHost(...)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | ✅     |
| Activate event                     | `$activateByEvent(LAND_ACTIVATE_EVENT ?? "*", 0)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | ✅     |
| Gate                               | `Test/MainContext.test.ts` (89 identifiers / 565 methods, generated `MainThreadProtocol.ts` rows and digest, `DriveCalls`), `Test/Tiles.test.ts`, `Test/MainContextReceipt.test.ts`, `Test/Relay.test.ts`                                                                                                                                                                                                                                                                                                                                                           | ✅     |
| Reverse bridge                     | `Source/Protocol/Reverse.ts` maps `cocoon:notify`/`cocoon:request` onto `ExtHostContext` proxies (webview, progress, configuration, workspace, activation, tree, SCM, debug, decorations, URI, tests, quick input, language features, documents/editors/tabs via `Source/Protocol/EditorFlow.ts`, terminals, tasks, auth, MCP, search, tunnels, custom editors); generated route tables; unmapped methods answer `Cocoon:Reverse:UnmappedRequest/Notification:<method>`                                                                                             | ✅     |
| [`Vine`][Vine] 🌿 server           | `Source/Protocol/Server.ts` serves `Vine.CocoonService/ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, `OpenChannelFromMountain` on loopback; token-checked; relays ext-host frames as `Vine.MountainService/SendCocoonNotification` `extensionHostMessage`                                                                                                                                                                                                                                                                                 | ✅     |

> [!NOTE]
>
> `MainContext` methods are classified (authored `Native` for the 6 bootstrap
> replies, Maintain Codegen `MainThreadProtocol` generated `Relay` for the rest,
> explicit `Discard` only for an undeclared method). Workspace and configuration
> are seeded from `InitData` ([`Mountain`][Mountain] ⛰️ supplies the init file
> and passes it as `LAND_INIT_DATA_FILE`); when absent they start empty and
> `autoStart` is `false`. `Source/Protocol/Reverse.ts` applies configuration and
> workspace-folder deltas at runtime. When `DebugServer` is set, `/health`
> exposes `bridge.MainContext` and `bridge.Lifecycle`.

---

## Init Data 📦

| Check                  | [`Cocoon`][Cocoon] 🦋 implementation                                                   | Status |
| ---------------------- | -------------------------------------------------------------------------------------- | ------ |
| Explicit init file     | `LAND_INIT_DATA_FILE` wins when present and is normalized through `NormalizeInitData`  | ✅     |
| Extension scan         | `LAND_EXTENSION_DIRS` or resolved extensions root                                      | ✅     |
| Storage/log dirs       | `LAND_STORAGE_HOME`, `LAND_LOGS_DIR`, or temp defaults                                 | ✅     |
| Product metadata       | [`Rest`][Rest] ⛱️ product metadata or environment fallbacks                            | ✅     |
| Telemetry logging only | `isExtensionTelemetryLoggingOnly: true`                                                | ✅     |
| Version check          | `VerifyCommit` throws `Cocoon:InitData:VersionMismatch:<init>:<product>` on a mismatch | ✅     |
| Packaging check        | `VerifyPackaging` requires `type: "module"` and, when `main` is set, an out entry      | ✅     |

---

## Telemetry 📡

| Check             | [`Cocoon`][Cocoon] 🦋 implementation                                                                                                                                                                                                          | Status |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| OTLP only         | `Source/Telemetry/OTLPBridge.ts` posts `resourceSpans` to `<Pipe>/v1/traces`                                                                                                                                                                  | ✅     |
| Dev opt-in        | `Emit && Capture && NODE_ENV !== "production"`                                                                                                                                                                                                | ✅     |
| Single pipe       | OTLP is the only telemetry pipeline; the overlay sets `Emit=false` and `Capture=false`, code fallbacks are `Emit=true`/`Capture=true`, `Trace` is read from the environment, and `Record` gates [`Mountain`][Mountain] ⛰️'s dev-log file sink | ✅     |
| Failure behaviour | Disables export for the process; never retries                                                                                                                                                                                                | ✅     |
| Span events       | `WithSpan` emits `<Name>`/`<Name>:error`; `Source/Hooks/Telemetry.ts` maps `$publicLog`/`$publicLog2` to `maincontext.<Method>` spans when active                                                                                             | ✅     |

---

## Debug Server 🐞

| Check               | [`Cocoon`][Cocoon] 🦋 implementation                                                                       | Status |
| ------------------- | ---------------------------------------------------------------------------------------------------------- | ------ |
| Loopback only       | Binds `127.0.0.1`                                                                                          | ✅     |
| Configurable port   | `DebugServerPortCocoon` (default `9934`, `0` = ephemeral)                                                  | ✅     |
| Layer gate          | Starts only for `cocoon` or `both`                                                                         | ✅     |
| JSON responses      | All routes answer `application/json`                                                                       | ✅     |
| Health payload      | `/health` carries `bridge.MainContext` and `bridge.Lifecycle` (wired by the composition root) plus `build` | ✅     |
| No production guard | Only the `DebugServer` value decides whether the listener starts                                           | ✅     |

---

## Build 📦

| Check               | [`Cocoon`][Cocoon] 🦋 implementation                                                                                                                                                 | Status |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Build configuration | `Source/Configuration/` (`Source/Configuration/Route.ts`, `Source/Configuration/Variants.ts`, `Source/Configuration/BundlePlan.ts`) compiled to `Configuration/`                     | ✅     |
| Configuration build | `Source/prepublishOnly.sh` first stage (`Rest Compile --Input Source/Configuration --Output Configuration`)                                                                          | ✅     |
| Source compile      | `Source/**/*.ts` -> `Target/` via `Rest Compile` (OXC); dev source maps or minified output                                                                                           | ✅     |
| Content bundles     | `Rest Bundle` (Rolldown) for `Main`, `Child`, `Bridge`, and `Hooks` via `Configuration/BundlePlan.js`                                                                                | ✅     |
| Dev watch           | `Source/Run.sh` (`pnpm Run`) compiles configuration and runs `Rest Watch`                                                                                                            | ✅     |
| Smoke               | `Source/Smoke.mjs` (`pnpm smoke`) builds variants, load-checks outputs, runs route smokes, writes `Target/receipts/Build.json`                                                       | ✅     |
| Scripts             | `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`; [`Maintain`][Maintain] 💪🏻 owns the build/update/format CLI (`Maintain Build --Profile <name>` / `--Variant <name>`) | ✅     |
| Gate                | `pnpm run gate` = `pnpm test` + `pnpm type-check` + `pnpm smoke`                                                                                                                     | ✅     |

---

## Boundaries 🧭

| Boundary                 | Owner                                                                                                | Status |
| ------------------------ | ---------------------------------------------------------------------------------------------------- | ------ |
| Compiled VS Code tree    | [`Rest`][Rest] ⛱️                                                                                    | ✅     |
| Extension host process   | [`Cocoon`][Cocoon] 🦋 (default `CocoonInProcess`; opt-in `CocoonChild`/`WebWorker`/`Stdio`)          | ✅     |
| Native host and restart  | [`Mountain`][Mountain] ⛰️                                                                            | ✅     |
| Rust/WASM extension host | [`Grove`][Grove] 🌳 (`Provides: ["extension-host"]`, Wasmtime sandbox; not a store)                  | ✅     |
| gRPC link                | [`Vine`][Vine] 🌿 (loopback, token, optional TLS; [`Cocoon`][Cocoon] 🦋 serves `Vine.CocoonService`) | ✅     |
| Build/update/format CLI  | [`Maintain`][Maintain] 💪🏻                                                                            | ✅     |

---

## Related Documentation 📖

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Source Reference][SourceRefactoringPlan] - module map and data flow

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
