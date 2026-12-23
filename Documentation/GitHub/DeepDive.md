<table>
	<tr>
		<td colspan="1">
			<h3 align="center">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://editor.land/Dark/Image/GitHub/Land.svg" />
					<source media="(prefers-color-scheme: light)" srcset="https://editor.land/Image/GitHub/Land.svg" />
					<img width="28" alt="Land Logo" src="https://editor.land/Image/GitHub/Land.svg" />
				</picture>
			</h3>
		</td>
		<td colspan="3" valign="top">
			<h3 align="center">
				Cocoon&#x2001;🦋
			</h3>
		</td>
	</tr>
</table>

---

# **Cocoon**&#x2001;Deep Dive&#x2001;🦋

Cocoon is the single-process Node host for the vanilla VS Code extension host
compiled by Rest. It is deliberately thin: it owns startup, the IPC listener,
the `Ready`/`Initialized` handshake, `MainContext` handlers, and the small set
of telemetry, logging, diagnostic, and build modules around that host.

---

## Core Architecture Principles

| Principle                   | Description                                                                                                                                                                                                                | Key Components                                               |
| :-------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| **Single process**          | The process that owns the pipe/socket also imports `extensionHostProcess.js`; there is no child spawn or relay                                                                                                             | `Bootstrap/Implementation/Cocoon/Main.ts`                    |
| **Vanilla host**            | Extensions run against Microsoft's compiled extension host from Rest, not a local API reimplementation                                                                                                                     | `ResolveOut`, `RPCProtocol`, `MainContext`, `ExtHostContext` |
| **Rest owns compiled code** | Rest produces `Target/Microsoft/VSCode/out`; Cocoon only resolves and imports it                                                                                                                                           | `@codeeditorland/rest`, `LAND_VSCODE_OUT`                    |
| **Minimal bridge**          | Cocoon classifies every `MainContext` method (authored `Native` 6 bootstrap replies, Water Emit generated `Relay` by default with `Upstream` reserved, explicit `Discard` for unknown) and drives `ExtHostContext` proxies | `Protocol/MainContext.ts`, `Protocol/Drive.ts`               |
| **Dev-opt-in telemetry**    | OTLP spans only; disabled in production and by `Emit`/`Capture`                                                                                                                                                            | `Telemetry/OTLPBridge.ts`, `Telemetry/Configuration.ts`      |
| **Small shell surface**     | One build script: `prepublishOnly.sh`                                                                                                                                                                                      | `Source/prepublishOnly.sh`                                   |

---

## Source Tree

The Element currently has these top-level source entries:

```text
Source/
+-- Bootstrap/Implementation/Cocoon/Main.ts      (composition root)
+-- Protocol/{MainContext,Relay,Rest,InitData,Socket,Handshake,Drive,Tiles}.ts
+-- Bridge/MainContext.ts                RegisterBridge (Relay-forwarding handlers)
+-- Bootstrap/Implementation/Cocoon/Child.ts   Child variant (LAND_EXTHOST_CHILD=1)
+-- Bootstrap/Implementation/Cocoon/Hosting.ts HostingPlan (InProcess/Child/Worker/External/None/Unsupported)
+-- Bootstrap/Implementation/Cocoon/Port.ts    RunPort MessagePort handshake
+-- Bootstrap/Implementation/Cocoon/Worker.ts  RunWorker worker_threads hosting
+-- Bootstrap/Implementation/Cocoon/Stdio.ts   RunStdio stdio-framed child hosting
+-- Hooks/{Enabled,Telemetry,Debug,DevLog}.ts  optional hooks (LAND_COCOON_HOOKS)
+-- Configuration/Route.ts              Route record + Vine Route.rs policy mirror
+-- Configuration/Variants.ts           build/hosting/transport variant table
+-- Configuration/ESBuild/{Bootstrap.ts,Target.ts,Config/**,Constant/**}
+-- Debug/Server.ts
+-- Services/Dev/Log.ts
+-- Telemetry/{Configuration.ts,OTLPBridge.ts}
+-- Utility/Land/Fix/Log.ts
+-- ESBuild.ts + ESBuild.js
+-- prepublishOnly.sh
Test/                                            (vitest gates, 15 files / 100 tests)
vitest.config.ts                                 (sequential runner, 15 s timeouts)
```

### `Bootstrap/Implementation/Cocoon/Main.ts`

`Main.ts` is a composition root over the protocol boundaries:

- `Protocol/Rest.ts` `ResolveOut()` walks `LAND_VSCODE_OUT`,
  `@codeeditorland/rest`'s `Target/Microsoft/VSCode/out`, and relative
  `Rest/Target/Microsoft/VSCode/out` / `Static/Application` candidates until it
  finds `vs/workbench/api/node/extensionHostProcess.js`.
- `Protocol/InitData.ts` `BuildInitData()` reads `LAND_INIT_DATA_FILE` when it
  exists; otherwise it scans `LAND_EXTENSION_DIRS` (or the resolved extensions
  root), creates `globalStorage`, `workspaceStorage`, and log directories under
  `LAND_STORAGE_HOME` / `LAND_LOGS_DIR` (or temp defaults), and returns the init
  payload. `parentPid` is the Cocoon process itself.
- `Protocol/Socket.ts` `Listen()`/`PipePath()` creates the Windows named pipe or
  Unix socket, handles `SIGINT`/`SIGTERM` cleanup (`Cleanup()` destroys sockets,
  closes the server, removes the socket file); `Main.ts` sets
  `VSCODE_EXTHOST_IPC_HOOK`, `VSCODE_PARENT_PID`, and `_VSCODE_FILE_ROOT`, then
  imports the extension host in-process.
- On connection, `PersistentProtocol` wraps the socket; `Protocol/Handshake.ts`
  `CreateHandshake()` drives `Ready` -> `Initialized` -> RPC (each hook at most
  once); `RegisterMainContext` installs `MainContext` handlers with a `Ledger`;
  `Protocol/Drive.ts` `Drive()` initializes workspace/configuration and starts
  the extension host.
- `Main.ts` registers `Debug/Server` `RegisterHooks({ Health })` and calls
  `Start()` (no-op unless `DebugServer` is set) so `/health` carries
  `bridge.MainContext` (`Native`/`Relay`/`Upstream`/`Discard`/`Generated`/
  `Surfaces`/`Reasons`).

> [!NOTE]
>
> Because hosting is in-process, an extension-host crash exits the Cocoon
> process. Mountain's health monitor owns restart.

### `MainContext` handlers

`Protocol/MainContext.ts` registers a proxy for every `MainContext` entry and
classifies each call through `Classify(Name, Method)`:

- `Native` (6 bootstrap replies, authored override): `$getInitialState` forwards
  through the active Relay hook to Mountain's `getInitialState` route
  (`WindowUI.rs`, the real main-window state recorded from Tauri `Focused`
  events) and answers `{ isActive, isFocused }` from that reply, falling back to
  `{ isActive: true, isFocused: true }` only when no hook is registered, the
  route is unmapped or the reply is not an object; `$getTools`/ `$getCommands`
  forward through the active Relay hook to Mountain's `getTools`/`getCommands`
  routes (returning `[]` only when no hook is registered or the route is
  unmapped; `$getTools` records are normalized to the ext-host
  `id`/`modelDescription` DTO shape); `$getExtension` returns `null`;
  `$asBrowserUri` echoes its first argument; `$logExtensionHostMessage` prints
  `[exthost:console]`.
- `Relay` (from the Water Emit generated
  `Configuration/Generated/MainContext.ts`; every declared method is `Relay` by
  default and `Upstream` is reserved): forwards through `Protocol/Relay.ts`
  `CreateRelay()` to Mountain's loopback gRPC
  `Vine.CocoonService/ ProcessMountainRequest` with the `VINE_AUTH_TOKEN`
  header; evidence is `observed:Harness/Events.json:<key>` when observed, else
  `Rest:extHost.protocol:<key>`. A rejection records
  `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and propagates,
  except Mountain's `-32601`/`Unimplemented`/`Method ... not found` (records
  `Cocoon:MainContext:Relay:Passthrough:...` and resolves `undefined`); counts:
  6 `Native`, 559 `Relay`, 0 `Upstream`, 0 `Discard`.
- `Discard` (undeclared method): records
  `Cocoon:MainContext:Unknown:<surface>/$<method>` and resolves `undefined`.
- `Protocol/Reverse.ts` `CreateReverse()` dispatches calls from Mountain/Sky
  (`cocoon:notify` / `cocoon:request`) into the ext-host proxies:
  `webview.message`, `webview.dispose`, `webview.viewState`,
  `webview.resolveView`, `progress.cancel`, `configuration.changed`,
  `configuration.change`, `$deltaWorkSpaceFolders`, `$activateByEvent` and
  `$deltaExtensions`, plus the language-id, syntax-highlighting and secret
  callback families and the auth/MCP, notebook serializer/status-bar and LM
  binary-buffer routes. Unmapped methods answer
  `Cocoon:Reverse:UnmappedRequest/Notification:<method>`.
- Gate: `Test/MainContext.test.ts` proves the generated table (89 shapes / 565
  methods, `RELAY_COUNT` 565, `UPSTREAM_COUNT` 0, `DIGEST`) against Water
  `Target/Protocol.json`, 89/89 route partition and Policy rows,
  `Test/Relay.test.ts` proves the gRPC wire codec/headers/error mapping, and
  `Test/Observed.test.ts` classifies the observed MainThread shapes from Water
  `Target/Harness/Events.json`.

### `Telemetry/OTLPBridge.ts` and `Telemetry/Configuration.ts`

- Configuration reads `Pipe` (default `http://127.0.0.1:4318`), `Emit`,
  `Capture`, and `NODE_ENV`.
- `Emit` is `Emit && Capture && NODE_ENV !== "production"`; only `false`, `0`,
  `off`, and `""` count as false.
- `CaptureSpan()` builds a `resourceSpans` payload and starts a 200 ms HTTP(S)
  request; `WithSpan()` times a body and emits `<Name>` or `<Name>:error`.
- `OTLPAvailable` starts from `Emit`, flips to `false` on the first non-2xx,
  request error, or synchronous throw, and never retries. Spans are not batched
  or flushed on exit.
- PostHog is decommissioned; there is no second telemetry pipe.

### `Debug/Server.ts`

- `Start()` binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`, `0` =
  ephemeral) when `DebugServer` selects `cocoon` or `both`; it is idempotent
  while running. `Ready()` resolves the actual bound port (rejects
  `Debug:Server:NotStarted` / `Debug:Server:Listen:<code>` and clears the
  instance on a listen error); `Stop()` returns a promise that resolves after
  `close()`.
- Routes: `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes`;
  `POST /execute`, `/command`.
- `RegisterHooks()` supplies `ListCommands`, `ExecuteCommand`, and
  `ListExtensions`; without hooks the lists report `unavailable`.
- `/execute` evaluates JavaScript in the Cocoon process with no isolation; it is
  a development tool.

### `Services/Dev/Log.ts` and `Utility/Land/Fix/Log.ts`

- `CocoonDevLog(Tag, Message, Detail?)` writes `[DEV:<TAG>]` to stdout when
  `Trace` enables the tag; `all`/`short` enable all tags.
- `LandFixLog` writes `[LandFix:<Tag>]` lines gated by `Mend` (`off`, `short`,
  `long`, or an exact tag allowlist), with `DebugOnce`/`InfoOnce` deduplication.

### Build configuration

- `Configuration/ESBuild/Config/Base` defines shared options; `Compile`,
  `Bootstrap`, and `Target` specialize them.
- `ESBuild.ts` exposes standalone options for the Configuration build.
- `prepublishOnly.sh` runs three stages: build configuration, compile
  `Source/**/*.ts` (ESBuild by default, or `Compiler=Rest`), and bundle
  `Main.ts` as a self-contained file for `.app` distribution.

---

## Process and Transport Boundaries

| Boundary                       | Owner    | Notes                                                                        |
| ------------------------------ | -------- | ---------------------------------------------------------------------------- |
| Compiled VS Code tree          | Rest     | `Target/Microsoft/VSCode/out`, exposed as `@codeeditorland/rest`             |
| Extension host process         | Cocoon   | Single process; hosts `extensionHostProcess.js`                              |
| Native host and restart policy | Mountain | Mountain supervises the Cocoon process and owns native handlers              |
| RPC to Mountain                | Vine     | Loopback gRPC, token-authenticated, optional TLS                             |
| Rust/WASM extension host       | Grove    | Separate host, `Provides: ["extension-host"]`, Wasmtime sandbox; not a store |

---

## Telemetry and Diagnostics

```mermaid
flowchart LR
    Span["CaptureSpan / WithSpan"] --> Gate{"Emit && Capture && NODE_ENV != production"}
    Gate -->|"no"| Drop["return"]
    Gate -->|"yes"| Post["POST <Pipe>/v1/traces"]
    Post -->|"non-2xx or error"| Off["OTLPAvailable = false"]
    Post -->|"2xx"| Done["done"]
```

---

## Related Documentation

- [Architecture](./Architecture.md)
- [VS Code Validation Checklist](./VsCodeValidationChecklist.md)
- [Cocoon Implementation Summary](./CocoonImplementationSummary.md) (historical)
- [Hand-Authored and Duplication Report](../../../../../.notes/architecture/Hand-Authored-and-Duplication-Report.md)
- [Stubs, TODOs, and Unimplemented Report](../../../../../.notes/architecture/Stubs-TODOs-Unimplemented-Report.md)

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)
