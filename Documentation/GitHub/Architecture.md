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

# **Cocoon** Architecture

`Cocoon` is the Node.js extension host of `Land`.

- `Cocoon` runs the vanilla VS Code extension host compiled by `Rest` in a
  single Node process.
- It does not implement or translate the `vscode` API itself.
- The hosted extension host communicates over VS Code's `RPCProtocol`, with
  `MainContext` handlers supplied by Cocoon and `ExtHostContext` proxies driven
  by Cocoon.
- Native work crosses the Vine gRPC contract to `Mountain`: loopback only,
  token-authenticated, optionally TLS-wrapped.

---

## Table of Contents 📖

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Startup Sequence](#startup-sequence)
4. [MainContext and ExtHostContext](#maincontext-and-exthostcontext)
5. [Rest Output Resolution](#rest-output-resolution)
6. [Telemetry](#telemetry)
7. [Debug Server](#debug-server)
8. [Logging](#logging)
9. [Build and Scripts](#build-and-scripts)
10. [Related Documentation](#related-documentation)

---

```mermaid
graph TB
    subgraph Cocoon["Cocoon Single-Process Node Host"]
        MAIN["Bootstrap/Implementation/Cocoon/Main.ts<br/>pipe/socket listener + import"]
        PIPE["Named pipe / Unix socket"]
        EH["extensionHostProcess.js<br/>vanilla VS Code extension host"]
        RPC["RPCProtocol<br/>MainContext / ExtHostContext"]
        LOG["Services/Dev/Log.ts<br/>Utility/Land/Fix/Log.ts"]
        TEL["Telemetry/OTLPBridge.ts<br/>OTLP only, dev opt-in"]
        DBG["Debug/Server.ts<br/>loopback inspection"]
    end

    REST["Rest compiled tree<br/>Target/Microsoft/VSCode/out"] --> MAIN
    MAIN --> PIPE
    MAIN --> EH
    EH --> RPC
    MAIN --> RPC
    MAIN --> LOG
    MAIN --> TEL
    MAIN --> DBG
    RPC <-->|"Vine gRPC: loopback + token + optional TLS"| MOUNTAIN["Mountain"]
```

## Overview 📋

`Cocoon` is a small TypeScript/Node wrapper around the compiled VS Code
extension host. The Element owns process startup, extension-host handshake,
init-data construction, telemetry, diagnostics, and build configuration. The
extension API implementation itself comes from Microsoft's code compiled by
Rest.

| Attribute    | Value                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| Language     | `TypeScript` on Node.js                                                      |
| Role         | Single-process host of vanilla `extensionHostProcess.js`                     |
| Hosted code  | Rest's compiled tree (`@codeeditorland/rest`, `Target/Microsoft/VSCode/out`) |
| RPC          | VS Code `RPCProtocol`, `MainContext`, `ExtHostContext`                       |
| Telemetry    | OTLP only, dev-opt-in; PostHog decommissioned                                |
| Native link  | Vine gRPC, loopback + token + optional TLS                                   |
| Shell script | `Source/prepublishOnly.sh` only                                              |

---

## Architecture 🏗️

```text
Source/
+-- Bootstrap/
|   +-- Implementation/Cocoon/Main.ts   composition root: wires Protocol boundaries
|                                       and Debug/Server; imports extensionHostProcess.js
+-- Protocol/
|   +-- MainContext.ts                  MainContext classification (generated Relay, Upstream reserved + Native override) + Ledger
|   +-- Relay.ts                        CreateRelay (route-aware gRPC to Mountain Vine.CocoonService/ProcessMountainRequest)
|   +-- Reverse.ts                      Reverse dispatcher (Mountain/Sky -> ExtHostContext proxies)
|   +-- Rest.ts                         ResolveOut (Rest output resolution)
|   +-- InitData.ts                     BuildInitData / ScanExtensions / defaults
|   +-- Socket.ts                       PipePath / Listen / Cleanup
|   +-- Handshake.ts                    Ready -> Initialized -> RPC state machine
|   +-- Drive.ts                        ExtHostContext drive calls
|   +-- Tiles.ts                        CocoonTiles registry + InitDataDefaults
+-- Bridge/MainContext.ts               RegisterBridge (Relay-forwarding handlers)
+-- Bootstrap/Implementation/Cocoon/Child.ts  Child variant (LAND_EXTHOST_CHILD=1)
+-- Hooks/{Enabled,Telemetry,Debug,DevLog}.ts optional hooks (LAND_COCOON_HOOKS)
+-- Configuration/Route.ts               Route record + Vine Route.rs policy mirror
+-- Configuration/Variants.ts            build/hosting/transport variant table
+-- Telemetry/
|   +-- Configuration.ts                Emit / Capture / Pipe from env
|   +-- OTLPBridge.ts                   resourceSpans POST to <Pipe>/v1/traces
+-- Debug/
|   +-- Server.ts                       loopback HTTP inspection server (+ /health bridge)
+-- Services/
|   +-- Dev/Log.ts                      [DEV:<TAG>] logger gated by Trace
+-- Utility/
|   +-- Land/Fix/Log.ts                 [LandFix:<Tag>] logger gated by Mend
+-- Configuration/ESBuild/
|   +-- Base, Bootstrap, Compile, Target
+-- ESBuild.ts, ESBuild.js              shared build options
+-- prepublishOnly.sh                   build entry
Test/                                   vitest gates (15 files / 100 tests)
vitest.config.ts                        sequential runner, 15 s timeouts
```

### Module Map 🗺️

| Path                                                | Purpose                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts`    | Composition root: delegates to `Protocol/{Rest,InitData,Socket,Handshake,MainContext,Drive}` and wires `Debug/Server` `/health` `bridge.MainContext`                                                                                                                                                                                                         |
| `Source/Protocol/MainContext.ts`                    | Classifies every `MainContext` method (generated `Relay` by default, `Upstream` reserved + authored `Native` 6 bootstrap override, `Discard` for unknown), keeps the `Ledger`, registers handlers                                                                                                                                                            |
| `Source/Protocol/Relay.ts`                          | `CreateRelay` route-aware gRPC transport to Mountain's `Vine.CocoonService/ProcessMountainRequest` (policy from `LandRoute*`/`LandTransport`, auth token, TLS/CA on Remote, explicit error mapping)                                                                                                                                                          |
| `Source/Protocol/Reverse.ts`                        | `CreateReverse`/`DispatchRequest`/`DispatchNotification` - maps `cocoon:notify`/`cocoon:request` methods (`webview.*`, `progress.cancel`, configuration/workspace/extension notifications, the language-id, syntax-highlighting and secret callbacks and the auth/MCP, notebook serializer/status-bar and LM binary-buffer routes) onto the ext-host proxies |
| `Source/Configuration/Route.ts`                     | Route record + Vine `Route.rs`/Mountain `Route.rs` policy, profile/overlay, preset and branch mirror shared by Relay and build configs                                                                                                                                                                                                                       |
| `Source/Configuration/Variants.ts`                  | Build/hosting/transport variant table (`Main`/`Child`/`Bridge`/`Hooks`/`Bundle`/`Source` + retained mappings) and selection                                                                                                                                                                                                                                  |
| `Source/Bridge/MainContext.ts`                      | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls to Mountain                                                                                                                                                                                                                                                                     |
| `Source/Bootstrap/Implementation/Cocoon/Child.ts`   | `RunChild`/`ChildEnvironment` - extension-host child variant                                                                                                                                                                                                                                                                                                 |
| `Source/Bootstrap/Implementation/Cocoon/Hosting.ts` | `HostingPlan` - runtime hosting selection (InProcess/Child/Worker/External/None/Unsupported)                                                                                                                                                                                                                                                                 |
| `Source/Bootstrap/Implementation/Cocoon/Port.ts`    | `RunPort` - extension-host MessagePort handshake + `RPCProtocol` wiring                                                                                                                                                                                                                                                                                      |
| `Source/Bootstrap/Implementation/Cocoon/Worker.ts`  | `RunWorker` - `worker_threads` Worker hosting over MessagePort                                                                                                                                                                                                                                                                                               |
| `Source/Bootstrap/Implementation/Cocoon/Stdio.ts`   | `RunStdio` - length-prefixed stdio child hosting                                                                                                                                                                                                                                                                                                             |
| `Source/Protocol/Socket.ts`                         | `TransportPlan`/`SocketSource`/`Inherited` - runtime transport selection (Pipe/Bridge listen, InheritedSocket fd, MessagePort/Stdio plans; `SocketSource` refuses non-socket with `NotSocket`)                                                                                                                                                               |
| `Source/Hooks/`                                     | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS`                                                                                                                                                                                                                                                                                     |
| `Source/Protocol/Rest.ts`                           | `ResolveOut` - Rest output resolution                                                                                                                                                                                                                                                                                                                        |
| `Source/Protocol/InitData.ts`                       | `BuildInitData` - init payload, extension scan, explicit defaults                                                                                                                                                                                                                                                                                            |
| `Source/Protocol/Socket.ts`                         | `PipePath`/`Listen`/`Cleanup` - extension-host IPC listener lifecycle                                                                                                                                                                                                                                                                                        |
| `Source/Protocol/Handshake.ts`                      | `CreateHandshake` - `Ready` -> `Initialized` -> RPC state machine                                                                                                                                                                                                                                                                                            |
| `Source/Protocol/Drive.ts`                          | `DriveCalls` + `Drive` - `ExtHostContext` drive calls                                                                                                                                                                                                                                                                                                        |
| `Source/Protocol/Tiles.ts`                          | `CocoonTiles` (6 `Relay` + 6 `Native` = 12 rows: 5 `DriveCalls` + 1 `DeltaCalls`), registry API (`Known`/`Handle`/`Evidence_Of`/`Evidence_Errors`/`Path_Errors`), `InitDataDefaults`                                                                                                                                                                         |
| `Source/Telemetry/OTLPBridge.ts`                    | Fire-and-forget OTLP span export; disables itself on the first failure and never retries                                                                                                                                                                                                                                                                     |
| `Source/Telemetry/Configuration.ts`                 | Reads `Pipe`, `Emit`, `Capture`, and `NODE_ENV`                                                                                                                                                                                                                                                                                                              |
| `Source/Debug/Server.ts`                            | `DebugServer`-gated HTTP server bound to loopback                                                                                                                                                                                                                                                                                                            |
| `Source/Services/Dev/Log.ts`                        | Tag-filtered diagnostic logger                                                                                                                                                                                                                                                                                                                               |
| `Source/Utility/Land/Fix/Log.ts`                    | Structured synchronous logger with once-only variants                                                                                                                                                                                                                                                                                                        |
| `Source/Configuration/ESBuild/**`                   | Per-target ESBuild configuration                                                                                                                                                                                                                                                                                                                             |
| `Source/ESBuild.ts`                                 | Standalone ESBuild options for the Configuration build                                                                                                                                                                                                                                                                                                       |
| `Source/prepublishOnly.sh`                          | Builds configuration, source, and the single-file Bootstrap bundle                                                                                                                                                                                                                                                                                           |

---

## Startup Sequence 🚀

1. `Protocol/Rest.ts` `ResolveOut()` picks the first candidate containing
   `vs/workbench/api/node/extensionHostProcess.js`: `LAND_VSCODE_OUT`, the
   `@codeeditorland/rest` package's `Target/Microsoft/VSCode/out`, or relative
   `Rest/Target/Microsoft/VSCode/out` / `Static/Application` paths. A missing
   Rest output throws.
2. `Protocol/InitData.ts` `BuildInitData()` reads `LAND_INIT_DATA_FILE` when
   present, otherwise scans `LAND_EXTENSION_DIRS` (or the resolved extensions
   root), creates storage and log directories, and assembles the init payload.
3. `Protocol/Socket.ts` `Listen()` creates a named pipe (Windows) or Unix socket
   (other platforms); `Main.ts` registers `SIGINT`/`SIGTERM` cleanup.
4. The same process sets `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK`,
   `VSCODE_PARENT_PID`, and `_VSCODE_FILE_ROOT`, then imports
   `extensionHostProcess.js` in-process. There is no child spawn and no
   parent/child relay.
5. On the connection, the host sends `Ready`; `Protocol/Handshake.ts`
   `CreateHandshake` sends init data. When the host sends `Initialized`, it
   creates `RPCProtocol`, registers `MainContext` handlers
   (`RegisterMainContext` + `Ledger`), and calls
   `ExtHostWorkspace.$initializeWorkspace`,
   `ExtHostConfiguration.$initializeConfiguration`, and
   `ExtHostExtensionService.$startExtensionHost` before activating
   `LAND_ACTIVATE_EVENT` (default `*`).

```mermaid
sequenceDiagram
    participant Cocoon as Cocoon Main.ts
    participant Pipe as pipe/socket
    participant EH as extensionHostProcess.js
    participant RPC as RPCProtocol

    Cocoon->>Pipe: listen
    Cocoon->>EH: import in-process
    EH->>Pipe: connect
    EH->>Cocoon: MessageType.Ready
    Cocoon->>EH: init data JSON
    EH->>Cocoon: MessageType.Initialized
    Cocoon->>RPC: new RPCProtocol
    Cocoon->>RPC: set MainContext handlers
    Cocoon->>EH: $initializeWorkspace / $initializeConfiguration / $startExtensionHost
    Cocoon->>EH: $activateByEvent
```

---

## MainContext and ExtHostContext 🔌

`MainContext` handlers are classified by `Source/Protocol/MainContext.ts`:

| Handler                      | Behaviour                                                                                                                                                                                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$getInitialState`           | Forwards through the Relay hook to Mountain's `getInitialState` route (real main-window state recorded from Tauri `Focused` events); falls back to `{ isActive: true, isFocused: true }` only without a hook, when unmapped or on a non-object reply (`Native`) |
| `$getTools` / `$getCommands` | Forward through the Relay hook to Mountain's `getTools`/`getCommands`; `[]` only without a hook or when unmapped (`Native`)                                                                                                                                     |
| `$getExtension`              | Returns `null` (`Native`)                                                                                                                                                                                                                                       |
| `$asBrowserUri`              | Echoes its argument (`Native`)                                                                                                                                                                                                                                  |
| `$logExtensionHostMessage`   | Prints to the console (`Native`)                                                                                                                                                                                                                                |
| Others                       | Explicit `Discard` with `Cocoon:MainContext:UnimplementedBootstrap:<surface>/$<method>` recorded in `Ledger`, answers `undefined`                                                                                                                               |

Cocoon drives `ExtHostWorkspace`, `ExtHostConfiguration`, and
`ExtHostExtensionService` through `RPCProtocol` proxies (`Protocol/Drive.ts`
`DriveCalls`). The workspace starts empty (`null`), configuration scopes are
empty, and `autoStart` is `false`. Gates: `Test/MainContext.test.ts` (89
identifiers / 565 methods, route partition, Policy rows, `DriveCalls`),
`Test/Observed.test.ts` (observed MainThread shapes), `Test/Tiles.test.ts`.

> [!NOTE]
>
> The hosted extension host inherits `process.env` plus `LAND_*`/`VSCODE_*`
> values; Cocoon does not sandbox it.

---

## Rest Output Resolution 📦

Rest owns the compiled VS Code tree. Cocoon only locates it and imports the
extension-host entry. The resolution order is:

1. `LAND_VSCODE_OUT`
2. `@codeeditorland/rest` package root + `Target/Microsoft/VSCode/out`
3. `Rest/Target/Microsoft/VSCode/out` relative to the working directory or
   module location
4. `Static/Application`

If no candidate contains `vs/workbench/api/node/extensionHostProcess.js`,
startup fails with an explicit error.

---

## Telemetry 📡

Telemetry is OTLP-only and opt-in for development. PostHog is decommissioned.

- `Telemetry/Configuration.ts` reads `Pipe` (default `http://127.0.0.1:4318`),
  `Emit`, `Capture`, and `NODE_ENV`.
- `Emit` is true only when `Emit` and `Capture` are true and
  `NODE_ENV !== "production"`.
- `OTLPBridge.ts` POSTs one `resourceSpans` payload to `<Pipe>/v1/traces` with a
  200 ms timeout, swallows failures, disables export for the process on the
  first failure, and never retries.
- Production builds fold the `NODE_ENV` check and drop the payload path.

---

## Debug Server 🐞

`Source/Debug/Server.ts` is an HTTP inspection server for the Cocoon layer.

- It starts only when `DebugServer` selects `cocoon` or `both`.
- It binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`; `0` =
  ephemeral). `Ready()` resolves the actual bound port (and rejects
  `Debug:Server:NotStarted` / `Debug:Server:Listen:<code>`, clearing the
  instance on listen errors); `Stop()` resolves after `close()`.
- Routes: `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes`;
  `POST /execute`, `/command`.
- It has no production guard; the `DebugServer` value alone decides whether the
  listener starts.

---

## Logging 📝

- `Services/Dev/Log.ts` writes `[DEV:<TAG>]` lines to stdout when `Trace`
  enables the tag (`all`/`short` enable every tag).
- `Utility/Land/Fix/Log.ts` writes `[LandFix:<Tag>]` lines gated by `Mend`
  (`off`, `short`, `long`, or a comma-separated tag allowlist).

---

## Build and Scripts 📦

- `Source/Configuration/ESBuild/` holds Base, Bootstrap, Compile, and Target
  configs.
- `Source/ESBuild.ts` holds standalone options for the Configuration build.
- `Source/prepublishOnly.sh` (variant build) and `Source/Smoke.mjs`
  (variant/route smoke + `Target/receipts/Build.json`) are the shell scripts in
  the Element. `prepublishOnly.sh` builds configuration, compiles
  `Source/**/*.ts`, and bundles `Source/Bootstrap/Implementation/Cocoon/Main.ts`
  as a self-contained file for `.app` distribution.
- `pnpm Run` maps to Maintain's build command, not to a shell script.

---

## Related Documentation 📖

- [DeepDive](./DeepDive.md) - module contracts and limits
- [VS Code Validation Checklist](./VsCodeValidationChecklist.md) - parity checks
- [Rest](https://github.com/CodeEditorLand/Rest/tree/Current/Documentation/GitHub/Architecture.md) -
  compiled VS Code tree owner
- [Mountain](https://github.com/CodeEditorLand/Mountain/tree/Current/Documentation/GitHub/Architecture.md) -
  native host and process supervisor
- [Grove](https://github.com/CodeEditorLand/Grove/tree/Current/Documentation/GitHub/Architecture.md) -
  Rust/WASM extension host (`Provides: ["extension-host"]`, Wasmtime sandbox)
- [Vine](https://github.com/CodeEditorLand/Vine/tree/Current/Documentation/GitHub/Architecture.md) -
  gRPC contract (loopback, token, optional TLS)

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)
