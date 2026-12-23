# VS Code Source Validation Checklist for Cocoon

This checklist validates that Cocoon hosts the vanilla VS Code extension host
compiled by Rest. Cocoon is not a reimplementation of the `vscode` API; the API
surface comes from Microsoft's compiled code.

## Validation Methodology&#x2001;✅

### Sources Compared

| Side           | What was read                                                           | Where it lives                                                               |
| -------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Cocoon Source  | Bootstrap, telemetry, debug, logging, build configuration               | [Source](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source)       |
| VS Code Source | Compiled extension host, `RPCProtocol`, `MainContext`, `ExtHostContext` | Rest's compiled tree (`Target/Microsoft/VSCode/out`)                         |
| Vine protocol  | gRPC contract between Mountain and Cocoon                               | [Vine](https://github.com/CodeEditorLand/Vine/tree/Current/Proto/Vine.proto) |

**Validation focus:** the hosted entry point resolves, the handshake completes,
the RPC context is wired, and no local API implementation remains.

---

## 1. Hosted Entry Point&#x2001;🚀

| Check                             | Cocoon implementation                                                                                                  | Status |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------ |
| Resolve Rest output               | `ResolveOut()` checks `LAND_VSCODE_OUT`, `@codeeditorland/rest`, and relative `Rest/Target/Microsoft/VSCode/out` paths | ✅     |
| Require `extensionHostProcess.js` | Throws when no candidate contains `vs/workbench/api/node/extensionHostProcess.js`                                      | ✅     |
| Single process                    | The same process owns the pipe/socket and imports the host in-process                                                  | ✅     |
| No child spawn                    | No `--child` respawn, no parent/child relay                                                                            | ✅     |

```ts
// Source/Bootstrap/Implementation/Cocoon/Main.ts
process.env["VSCODE_EXTHOST_IPC_HOOK"] = Pipe;
process.env["VSCODE_PARENT_PID"] = String(process.pid);
(globalThis as any)._VSCODE_FILE_ROOT = Out;
await import(
	pathToFileURL(
		path.join(Out, "vs/workbench/api/node/extensionHostProcess.js"),
	).href
);
```

---

## 2. Handshake&#x2001;🤝

| Check                  | Cocoon implementation                                                                                | Status |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | ------ |
| Listen before import   | `Protocol/Socket.ts` `PipePath`/`Listen` (named pipe or Unix socket)                                 | ✅     |
| Wait for `Ready`       | `Protocol/Handshake.ts` `CreateHandshake` (`IsReady`)                                                | ✅     |
| Send init data         | `SendInitData` hook (`Protocol.send(VSBuffer.fromString(...))`)                                      | ✅     |
| Wait for `Initialized` | `CreateHandshake` (`IsInitialized`)                                                                  | ✅     |
| Create RPC             | `StartRPC` hook (`new RPCProtocol(MessagePassing, null)`)                                            | ✅     |
| Cleanup on signals     | `SIGINT`/`SIGTERM` run `Protocol/Socket.ts` `Cleanup` (destroy sockets, close server, remove socket) | ✅     |

---

## 3. MainContext and ExtHostContext&#x2001;🔌

| Check                              | Cocoon implementation                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Status |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Register every `MainContext` entry | `RegisterMainContext(RPC, MainContext, Ledger)` (`Protocol/MainContext.ts`)                                                                                                                                                                                                                                                                                                                                                                                                   | ✅     |
| `$getInitialState`                 | Forwards through the Relay hook to Mountain's `getInitialState` route (`WindowUI.rs`) and returns the recorded `{ isActive, isFocused }`; falls back to `{ isActive: true, isFocused: true }` only when no hook is registered, the route is unmapped or the reply is not an object                                                                                                                                                                                            | ✅     |
| `$getTools` / `$getCommands`       | Forward through the Relay hook to Mountain's `getTools`/`getCommands` routes; return `[]` only when no hook is registered or the route is unmapped. `$getTools` records are normalized to the ext-host `id`/`modelDescription` DTO shape                                                                                                                                                                                                                                      | ✅     |
| `$getExtension`                    | Returns `null`                                                                                                                                                                                                                                                                                                                                                                                                                                                                | ✅     |
| `$asBrowserUri`                    | Echoes its argument                                                                                                                                                                                                                                                                                                                                                                                                                                                           | ✅     |
| `$logExtensionHostMessage`         | Prints `[exthost:console]`                                                                                                                                                                                                                                                                                                                                                                                                                                                    | ✅     |
| Other handlers                     | Generated `Configuration/Generated/MainContext.ts` kind: `Relay` (every declared method by default; forwarded through `Protocol/Relay.ts` to Mountain `Vine.CocoonService/ProcessMountainRequest` with `x-vine-auth-token`; failures record `Cocoon:MainContext:Relay:Failed:` and propagate, except Mountain `-32601`/`Unimplemented` which record `Cocoon:MainContext:Relay:Passthrough:` and resolve `undefined`; `Upstream` is reserved)                                  | ✅     |
| Drive workspace                    | `Protocol/Drive.ts` `DriveCalls` -> `ExtHostWorkspace.$initializeWorkspace(InitData.workspace ?? null, 1, true)`; Mountain supplies folders through `LAND_INIT_DATA_FILE`                                                                                                                                                                                                                                                                                                     | ✅     |
| Drive configuration                | `ExtHostConfiguration.$initializeConfiguration(ConfigurationData(InitData))` and `$acceptConfigurationChanged`; `InitData.landConfiguration` is normalized when supplied                                                                                                                                                                                                                                                                                                      | ✅     |
| Start extension host               | `ExtHostExtensionService.$startExtensionHost(...)`                                                                                                                                                                                                                                                                                                                                                                                                                            | ✅     |
| Activate event                     | `$activateByEvent(LAND_ACTIVATE_EVENT ?? "*", 0)`                                                                                                                                                                                                                                                                                                                                                                                                                             | ✅     |
| Gate                               | `Test/MainContext.test.ts` (89 identifiers / 565 methods, route partition, Policy rows, `DriveCalls`) and `Test/Observed.test.ts` (observed MainThread shapes)                                                                                                                                                                                                                                                                                                                | ✅     |
| Reverse bridge                     | `Protocol/Reverse.ts` maps `cocoon:notify`/`cocoon:request` methods (`webview.*`, `progress.cancel`, `configuration.changed`, `configuration.change`, `$deltaWorkSpaceFolders`, `$activateByEvent`, `$deltaExtensions`, the language-id, syntax-highlighting and secret callbacks and the auth/MCP, notebook serializer/status-bar and LM binary-buffer routes) onto `ExtHostContext` proxies; unmapped methods answer `Cocoon:Reverse:UnmappedRequest/Notification:<method>` | ✅     |

> [!NOTE]
>
> `MainContext` methods are classified (authored `Native` for the 6 bootstrap
> replies, Water Emit generated `Relay` for the rest, explicit `Discard` only
> for an undeclared method); they are intentionally minimal. Workspace and
> configuration are seeded from `InitData` (Mountain writes
> `CocoonInitData.json` and passes it as `LAND_INIT_DATA_FILE`); when absent
> they start empty and `autoStart` is `false`. `Protocol/Reverse.ts` applies
> configuration and workspace-folder deltas at runtime. When `DebugServer` is
> set, `/health` exposes the ledger at `bridge.MainContext`.

---

## 4. Init Data&#x2001;📦

| Check                  | Cocoon implementation                                  | Status |
| ---------------------- | ------------------------------------------------------ | ------ |
| Explicit init file     | `LAND_INIT_DATA_FILE` wins when present                | ✅     |
| Extension scan         | `LAND_EXTENSION_DIRS` or resolved extensions root      | ✅     |
| Storage/log dirs       | `LAND_STORAGE_HOME`, `LAND_LOGS_DIR`, or temp defaults | ✅     |
| Product metadata       | `product.json` or environment fallbacks                | ✅     |
| Telemetry logging only | `isExtensionTelemetryLoggingOnly: true`                | ✅     |

---

## 5. Telemetry&#x2001;📡

| Check                  | Cocoon implementation                                                 | Status |
| ---------------------- | --------------------------------------------------------------------- | ------ |
| OTLP only              | `Telemetry/OTLPBridge.ts` posts `resourceSpans` to `<Pipe>/v1/traces` | ✅     |
| Dev opt-in             | `Emit && Capture && NODE_ENV !== "production"`                        | ✅     |
| PostHog decommissioned | No PostHog module or pipe                                             | ✅     |
| Failure behaviour      | Disables export for the process; never retries                        | ✅     |

---

## 6. Debug Server&#x2001;🐞

| Check             | Cocoon implementation                    | Status |
| ----------------- | ---------------------------------------- | ------ |
| Loopback only     | Binds `127.0.0.1`                        | ✅     |
| Configurable port | `DebugServerPortCocoon` (default `9934`) | ✅     |
| Layer gate        | Starts only for `cocoon` or `both`       | ✅     |
| JSON responses    | All routes answer `application/json`     | ✅     |

---

## 7. Build&#x2001;📦

| Check               | Cocoon implementation                           | Status |
| ------------------- | ----------------------------------------------- | ------ |
| Build configuration | `Configuration/ESBuild/**`                      | ✅     |
| Configuration build | `prepublishOnly.sh` first stage                 | ✅     |
| Source compile      | `Source/**/*.ts` via ESBuild or `Compiler=Rest` | ✅     |
| Bootstrap bundle    | Single-file bundle for `.app` distribution      | ✅     |
| Shell scripts       | `prepublishOnly.sh` only                        | ✅     |

---

## 8. Boundaries&#x2001;🧭

| Boundary                 | Owner                                                                 | Status |
| ------------------------ | --------------------------------------------------------------------- | ------ |
| Compiled VS Code tree    | Rest                                                                  | ✅     |
| Extension host process   | Cocoon (single process)                                               | ✅     |
| Native host and restart  | Mountain                                                              | ✅     |
| Rust/WASM extension host | Grove (`Provides: ["extension-host"]`, Wasmtime sandbox; not a store) | ✅     |
| gRPC link                | Vine (loopback, token, optional TLS)                                  | ✅     |

---

## Related Documentation

- [Architecture](./Architecture.md)
- [DeepDive](./DeepDive.md)
- [README](./README.md)

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)
