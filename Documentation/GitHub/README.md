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
  `Rest/Target/Microsoft/VSCode/out` paths. Cocoon supplies `MainContext`
  handlers and calls `ExtHostContext` proxies (`ExtHostWorkspace`,
  `ExtHostConfiguration`, `ExtHostExtensionService`).
- **Telemetry.** OTLP only, dev-opt-in. `Source/Telemetry/OTLPBridge.ts` POSTs
  one `resourceSpans` payload to `<Pipe>/v1/traces` (default
  `http://127.0.0.1:4318`) and is gated by `Emit`, `Capture`, and
  `NODE_ENV !== "production"`. PostHog is decommissioned.
- **Debug server.** `Source/Debug/Server.ts` binds loopback on
  `DebugServerPortCocoon` (default `9934`) only when `DebugServer` selects the
  Cocoon layer; ports are configurable.
- **Build.** ESBuild configs live under `Source/Configuration/ESBuild`. The only
  shell script in the Element is `Source/prepublishOnly.sh`; `pnpm Run` maps to
  Maintain's build command, not a shell script.

## Source map

| Path                                             | Role                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts` | Process entry, Rest output resolution, init data, pipe/socket listener, RPC handshake, `MainContext` handlers |
| `Source/Telemetry/OTLPBridge.ts`                 | Fire-and-forget OTLP span exporter                                                                            |
| `Source/Telemetry/Configuration.ts`              | `Emit`/`Capture`/`Pipe` environment configuration                                                             |
| `Source/Debug/Server.ts`                         | Loopback inspection HTTP server for the Cocoon layer                                                          |
| `Source/Services/Dev/Log.ts`                     | Tag-filtered `[DEV:<TAG>]` logger gated by `Trace`                                                            |
| `Source/Utility/Land/Fix/Log.ts`                 | Structured `[LandFix:<Tag>]` logger gated by `Mend`                                                           |
| `Source/Configuration/ESBuild/**`                | Build configuration (Base, Bootstrap, Compile, Target)                                                        |
| `Source/ESBuild.ts`, `Source/ESBuild.js`         | Shared build options and emitted companion                                                                    |
| `Source/prepublishOnly.sh`                       | Builds configuration, source, and the self-contained Bootstrap bundle                                         |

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
