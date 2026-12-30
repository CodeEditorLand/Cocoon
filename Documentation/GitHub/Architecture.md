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

# [**Cocoon**][Cocoon] 🦋 Architecture

[`Cocoon`][Cocoon] 🦋 is the Node.js extension host of [`Land`][Land] 🏞️.

- [`Cocoon`][Cocoon] 🦋 runs the vanilla VS Code extension host compiled by
  [`Rest`][Rest] ⛱️ in a single Node process on its default `CocoonInProcess`
  route.
- It does not implement or translate the `vscode` API itself.
- The hosted extension host communicates over VS Code's `RPCProtocol`, with
  `MainContext` handlers supplied by [Cocoon][Cocoon] 🦋 and `ExtHostContext`
  proxies driven by [Cocoon][Cocoon] 🦋.
- Native work crosses the [Vine][Vine] 🌿 gRPC contract to
  [`Mountain`][Mountain] ⛰️: loopback only, token-authenticated, optionally
  TLS-wrapped. [Cocoon][Cocoon] 🦋 also serves the inbound `Vine.CocoonService`
  endpoints on loopback.

---

## Table of Contents 📑

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Startup Sequence](#startup-sequence)
4. [MainContext and ExtHostContext](#maincontext-and-exthostcontext)
5. [Reverse Bridge and Vine Server](#reverse-bridge-and-vine-server)
6. [Rest Output Resolution](#rest-output-resolution)
7. [Telemetry](#telemetry)
8. [Debug Server](#debug-server)
9. [Logging](#logging)
10. [Build and Scripts](#build-and-scripts)
11. [Related Documentation](#related-documentation)

---

```mermaid
graph TB
    subgraph Cocoon["Cocoon Single-Process Node Host"]
        MAIN["Source/Bootstrap/Implementation/Cocoon/Main.ts<br/>composition root + IPC listener"]
        PIPE["Named pipe / Unix socket"]
        EH["extensionHostProcess.js<br/>vanilla VS Code extension host"]
        RPC["RPCProtocol<br/>MainContext / ExtHostContext"]
        REV["Source/Protocol/Reverse.ts<br/>reverse dispatcher + EditorFlow"]
        SRV["Source/Protocol/Server.ts<br/>Vine.CocoonService gRPC"]
        LOG["Source/Services/Dev/Log.ts<br/>Source/Utility/Land/Fix/Log.ts"]
        TEL["Source/Telemetry/OTLPBridge.ts<br/>OTLP only, dev opt-in"]
        DBG["Source/Debug/Server.ts<br/>loopback inspection"]
    end

    REST["Rest compiled tree<br/>Target/Microsoft/VSCode/out"] --> MAIN
    MAIN --> PIPE
    MAIN --> EH
    MAIN --> RPC
    EH --> RPC
    MAIN --> REV
    REV --> RPC
    MAIN --> SRV
    RPC <-->|"MainContext Relay: Vine.CocoonService/ProcessMountainRequest"| MOUNTAIN["Mountain"]
    SRV <-->|"Mountain -> Cocoon: ProcessMountainRequest / SendMountainNotification / CancelOperation / OpenChannelFromMountain"| MOUNTAIN
    MAIN --> LOG
    MAIN --> TEL
    MAIN --> DBG
```

## Overview 📋

[`Cocoon`][Cocoon] 🦋 is a small TypeScript/Node wrapper around the compiled VS
Code extension host. The Element owns process startup, extension-host handshake,
init-data construction, the reverse bridge, the Cocoon-side [Vine][Vine] 🌿 gRPC
server, telemetry, diagnostics, and build configuration. The extension API
implementation itself comes from Microsoft's code compiled by [Rest][Rest] ⛱️.

| Attribute   | Value                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Language    | `TypeScript` on Node.js                                                                                                                        |
| Role        | Single-process host of vanilla `extensionHostProcess.js` (default `CocoonInProcess`)                                                           |
| Hosted code | [Rest][Rest] ⛱️'s compiled tree (`@codeeditorland/rest`, `Target/Microsoft/VSCode/out`)                                                        |
| RPC         | VS Code `RPCProtocol`, `MainContext`, `ExtHostContext`                                                                                         |
| Native link | [Vine][Vine] 🌿 gRPC, loopback + token + optional TLS; [Cocoon][Cocoon] 🦋 serves `Vine.CocoonService` on `COCOON_GRPC_PORT` (default `50052`) |
| Telemetry   | OTLP only, dev-opt-in                                                                                                                          |
| Scripts     | `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`; [Maintain][Maintain] 💪🏻 owns the build/update/format CLI                      |

---

## Architecture 🏗️

```text
Source/
+-- Bootstrap/Implementation/Cocoon/
|   +-- Main.ts            composition root: resolves Rest, selects hosting/transport, starts Vine server, imports extensionHostProcess.js
|   +-- Port.ts            RunPort: shared Ready/InitData/Initialized/RPC handshake
|   +-- Hosting.ts         HostingPlan (CocoonInProcess default, CocoonChild, WebWorker, ServerChild, None, WASM/unsupported)
|   +-- Child.ts           RunChild/ChildEnvironment (optional child hosting)
|   +-- Worker.ts          RunWorker (worker_threads + MessagePort)
|   +-- Stdio.ts           RunStdio (stdio-framed child)
|   +-- Lifecycle.ts       exit codes, termination budget, parent watch
+-- Protocol/
|   +-- MainContext.ts     MainContext classification + Ledger
|   +-- Relay.ts           CreateRelay (route-aware gRPC to Mountain ProcessMountainRequest)
|   +-- Reverse.ts         reverse dispatcher (Mountain/Sky -> ExtHostContext proxies)
|   +-- Server.ts          Vine.CocoonService gRPC server + ext-host frame relay
|   +-- Drive.ts           ExtHostContext drive calls
|   +-- EditorFlow.ts      editor/selection/tab mirror + state machine
|   +-- InitData.ts        BuildInitData / NormalizeInitData / Verify*
|   +-- Rest.ts            ResolveOut
|   +-- Socket.ts          PipePath / Listen / TransportPlan / SocketSource / Inherited
|   +-- Handshake.ts       Ready -> Initialized -> RPC state machine
|   +-- Tiles.ts           CocoonTiles + InitDataDefaults
|   +-- ReverseDefaults.ts buffers + lifecycle/storage-flush state machine
|   +-- Latency.ts         LatencyBudgets + Measure
|   +-- Generated/         ReverseRoutes.ts (generated), ReversePolicy.ts (authored)
|   +-- MainContext/       implementation subfolders
|   +-- Relay/             implementation subfolders
|   +-- Reverse/           implementation subfolders
|   +-- Drive/             implementation subfolders
+-- Bridge/MainContext.ts  RegisterBridge (Relay-forwarding handlers)
+-- Configuration/
|   +-- Route.ts           route record + Vine/Mountain policy mirror
|   +-- Variants.ts        build/hosting/transport variant table
|   +-- BundlePlan.ts      bundle inputs/defines per variant
+-- Hooks/                 optional Telemetry/Debug/DevLog hooks (LAND_COCOON_HOOKS)
+-- Telemetry/Configuration.ts  Emit / Capture / Pipe from env
+-- Telemetry/OTLPBridge.ts     resourceSpans POST to <Pipe>/v1/traces
+-- Debug/Server.ts        loopback HTTP inspection server (+ /health)
+-- Services/Dev/Log.ts    [DEV:<TAG>] logger gated by Trace
+-- Utility/Land/Fix/Log.ts [LandFix:<Tag>] logger gated by Mend
+-- Export.ts              export dialect/payload contracts
+-- Run.sh                 dev compile + watch (pnpm Run)
+-- prepublishOnly.sh      configuration + source + content bundles
+-- Smoke.mjs              variant/route smoke + Build.json receipt
Source/Protocol/Generated/MainThreadProtocol.ts  Maintain Codegen table (method/shape rows + digest)
Source/Protocol/MainContext/Inventory.ts derived method/shape inventory
Test/                                     vitest gates (20 files / 170 tests)
vitest.config.ts                          sequential runner, 15 s timeouts
tsconfig.check.json                       type-check project
```

### Module Map 🗺️

| Path                                                  | Purpose                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Source/Bootstrap/Implementation/Cocoon/Main.ts`      | Composition root: resolves [Rest][Rest] ⛱️ output, selects hosting/transport, starts the [Vine][Vine] 🌿 gRPC server, wires `Protocol/*` and `Hooks/*`, imports `extensionHostProcess.js`, and installs the storage-flush exit gate                                                  |
| `Source/Bootstrap/Implementation/Cocoon/Port.ts`      | `RunPort` - shared `Ready` -> `InitData` -> `Initialized` -> `RPCProtocol` handshake over a `MessagePortLike`; resets the Relay capture on close                                                                                                                                     |
| `Source/Bootstrap/Implementation/Cocoon/Hosting.ts`   | `HostingPlan` - runtime hosting selection (`CocoonInProcess` default, `CocoonChild`, `WebWorker`, `ServerChild` external, `None`, `WASM`/unsupported)                                                                                                                                |
| `Source/Bootstrap/Implementation/Cocoon/Child.ts`     | `RunChild`/`ChildEnvironment` - optional child hosting variant (`LAND_EXTHOST_CHILD=1`)                                                                                                                                                                                              |
| `Source/Bootstrap/Implementation/Cocoon/Worker.ts`    | `WorkerSource`/`RunWorker` - `worker_threads` Worker hosting over MessagePort                                                                                                                                                                                                        |
| `Source/Bootstrap/Implementation/Cocoon/Stdio.ts`     | `StdioChildSource`/`RunStdio` - length-prefixed stdio child hosting                                                                                                                                                                                                                  |
| `Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts` | Exit-code naming, termination budget, parent watch, and child terminate helpers                                                                                                                                                                                                      |
| `Source/Protocol/MainContext.ts`                      | Classifies every `MainContext` method (generated `Relay` by default, `Upstream` reserved + authored `Native` 6 bootstrap override, `Discard` for unknown), keeps the `Ledger`, registers handlers                                                                                    |
| `Source/Protocol/Relay.ts`                            | `CreateRelay` route-aware gRPC transport to [Mountain][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest` (policy from `LandRoute*`/`LandTransport`, `x-vine-auth-token`, TLS/CA on Remote, explicit error mapping)                                                          |
| `Source/Protocol/Reverse.ts`                          | `CreateReverse`/`DispatchRequest`/`DispatchNotification` - maps `cocoon:notify`/`cocoon:request` methods onto `ExtHostContext` proxies; backed by generated route tables and `EditorFlow`                                                                                            |
| `Source/Protocol/Generated/ReverseRoutes.ts`          | Generated reverse-route table (`Maintain Codegen Reverse`)                                                                                                                                                                                                                           |
| `Source/Protocol/Generated/ReversePolicy.ts`          | Authored reverse-route policy and derived route facts                                                                                                                                                                                                                                |
| `Source/Protocol/Server.ts`                           | `Start`/`Stop` for the loopback `Vine.CocoonService` HTTP/2 server (`ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, `OpenChannelFromMountain`), `x-vine-auth-token` check, ext-host sink, and frame relay to `/Vine.MountainService/SendCocoonNotification` |
| `Source/Protocol/Drive.ts`                            | `DriveCalls` + `DeltaCalls`; `Drive` initializes workspace/configuration, sends the initial `$acceptConfigurationChanged`, starts the extension host, activates events, and applies `LAND_EXTENSION_DELTA_FILE`                                                                      |
| `Source/Protocol/EditorFlow.ts`                       | Full-state editor/selection/active-editor/tab mirror and `DocumentOpened -> EditorAttached -> Active -> PropertiesChanged -> EditorDetached` state machine                                                                                                                           |
| `Source/Protocol/InitData.ts`                         | `BuildInitData` - `LAND_INIT_DATA_FILE` normalization or product/extension scan, explicit defaults, `VerifyCommit`/`VerifyPackaging`                                                                                                                                                 |
| `Source/Protocol/Rest.ts`                             | `ResolveOut` - [Rest][Rest] ⛱️ output resolution                                                                                                                                                                                                                                     |
| `Source/Protocol/Socket.ts`                           | `TransportPlan`/`SocketSource`/`Inherited`/`PipePath`/`Listen`/`Cleanup` - transport selection and IPC listener lifecycle                                                                                                                                                            |
| `Source/Protocol/Handshake.ts`                        | `CreateHandshake` - `Ready` -> `Initialized` -> `RPC` state machine                                                                                                                                                                                                                  |
| `Source/Protocol/Tiles.ts`                            | `CocoonTiles` (12 rows: 5 `DriveCalls` + 1 `DeltaCalls` + 6 `Native`), registry API (`Known`/`Handle`/`Evidence_Of`/`Evidence_Errors`/`Path_Errors`), `InitDataDefaults`                                                                                                             |
| `Source/Protocol/ReverseDefaults.ts`                  | Buffer/`SerializableObjectWithBuffers` helpers and extension-host lifecycle/storage-flush state machine                                                                                                                                                                              |
| `Source/Protocol/Latency.ts`                          | `LatencyBudgets` and `Measure`                                                                                                                                                                                                                                                       |
| `Source/Configuration/Route.ts`                       | Route record + Vine/Mountain policy, profile/overlay, preset and branch mirror shared by Relay and build configs                                                                                                                                                                     |
| `Source/Configuration/Variants.ts`                    | Build/hosting/transport variant table (`Main`/`Child`/`Bridge`/`Hooks`/`Bundle`/`Source` + hosting/transport rows) and selection                                                                                                                                                     |
| `Source/Configuration/BundlePlan.ts`                  | Bundle inputs and defines for one content variant; writes the define and target plan files consumed by `Rest Bundle`                                                                                                                                                                 |
| `Source/Bridge/MainContext.ts`                        | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls to [Mountain][Mountain] ⛰️                                                                                                                                                                              |
| `Source/Hooks/`                                       | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS` (`none`, or a comma-separated hook list; unset/empty enables all)                                                                                                                                           |
| `Source/Telemetry/OTLPBridge.ts`                      | Fire-and-forget OTLP span export; disables itself on the first failure and never retries                                                                                                                                                                                             |
| `Source/Telemetry/Configuration.ts`                   | Reads `Pipe`, `Emit`, `Capture`, and `NODE_ENV`                                                                                                                                                                                                                                      |
| `Source/Debug/Server.ts`                              | `DebugServer`-gated HTTP server bound to loopback; `/health` carries `bridge` (`MainContext`/`Lifecycle`) and `build`                                                                                                                                                                |
| `Source/Services/Dev/Log.ts`                          | Tag-filtered diagnostic logger                                                                                                                                                                                                                                                       |
| `Source/Utility/Land/Fix/Log.ts`                      | Structured synchronous logger with once-only variants                                                                                                                                                                                                                                |
| `Source/Export.ts`                                    | [Cocoon][Cocoon] 🦋 export dialect and payload contract declarations scanned by [Exchange][Exchange] 🔁                                                                                                                                                                              |
| `Source/Run.sh`                                       | Dev compile + watch entry (`pnpm Run`)                                                                                                                                                                                                                                               |
| `Source/prepublishOnly.sh`                            | Builds configuration, source, and the content bundles                                                                                                                                                                                                                                |
| `Source/Smoke.mjs`                                    | Variant load checks, route smokes, and `Target/receipts/Build.json`                                                                                                                                                                                                                  |

---

## Startup Sequence 🚀

1. `Source/Protocol/Rest.ts` `ResolveOut()` picks the first candidate containing
   the compiled `extensionHostProcess.js` entry: `LAND_VSCODE_OUT`, the
   `@codeeditorland/rest` package's `Target/Microsoft/VSCode/out`, or the
   relative [Rest][Rest] ⛱️ output and Static application candidates. A missing
   [Rest][Rest] ⛱️ output throws `Rest output not found; set LAND_VSCODE_OUT`
   with the tried candidates.
2. `HostingPlan()` selects hosting from `Source/Configuration/Variants.ts`:
   `CocoonInProcess` is the default for `CocoonNode`; `CocoonChild` is selected
   by `LAND_EXTHOST_CHILD=1`; `WebWorker` hosts in a `worker_threads` Worker;
   `ServerChild` reports External; `None` reports no extension host; `WASM` and
   unknown names throw `Cocoon:Hosting:<Name>:Unsupported` before any socket.
   `External` and `None` log and return before any listener or import.
3. `Source/Protocol/InitData.ts` `BuildInitData()` reads `LAND_INIT_DATA_FILE`
   and normalizes it when present; otherwise it scans `LAND_EXTENSION_DIRS` (or
   the resolved extensions root), creates `globalStorage`, `workspaceStorage`,
   and log directories under `LAND_STORAGE_HOME`/`LAND_LOGS_DIR` (or temp
   defaults), and assembles the init payload. `VerifyCommit` checks the init and
   product commits, and `VerifyPackaging` checks the [Rest][Rest] ⛱️ tree's
   module packaging. The composition root then creates the `MainContext` ledger
   and registers the debug health hooks (`Lifecycle` and `MainContext`).
4. `TransportPlan()` selects the transport from
   `Source/Configuration/Variants.ts`: `Pipe`/`Bridge` listen on
   `LAND_EXTHOST_SOCKET` or `PipePath()`; `InheritedSocket` wraps the inherited
   `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD`; `MessagePort` requires WebWorker
   hosting; `Stdio` runs the stdio-framed child.
5. In Listen mode, `Source/Protocol/Socket.ts` `Listen()` creates a named pipe
   (Windows) or Unix socket (other platforms), `StartServer()` starts the
   Cocoon-side `Vine.CocoonService` gRPC server on
   `127.0.0.1:${COCOON_GRPC_PORT || 50052}`, and `SIGINT`/`SIGTERM` cleanup
   stops the server and closes the listener. `OnConnection` registers
   `HandleConnection`.
6. `HandleConnection` loads `PersistentProtocol`, `NodeSocket`, and `VSBuffer`
   from the [Rest][Rest] ⛱️ output, attaches the accepted ext-host protocol as
   the `Source/Protocol/Server.ts` sink (`AttachExtHost`), installs the
   [Mountain][Mountain] ⛰️ request and notification handlers
   (`SetMountainHandlers`), and runs `RunPort` over the connection.
7. On the connection, the host sends `Ready`; `Source/Protocol/Handshake.ts`
   `CreateHandshake` sends init data once. When the host sends `Initialized`,
   `RunPort` creates `RPCProtocol` and calls `StartHost`. `StartHost` resets the
   process-wide Relay capture and the extension-host lifecycle, registers
   `MainContext` handlers (`RegisterMainContext` through
   `Source/Bridge/MainContext.ts` + `Ledger`), creates the
   `Source/Protocol/Reverse.ts` dispatcher, and calls `Drive`:
   `ExtHostWorkspace.$initializeWorkspace`,
   `ExtHostConfiguration.$initializeConfiguration`,
   `$acceptConfigurationChanged`, `ExtHostExtensionService.$startExtensionHost`,
   and `$activateByEvent` (`LAND_ACTIVATE_EVENT`, default `*`).
8. The same process sets `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK` (when a
   listener owns the pipe), `VSCODE_PARENT_PID`, and `_VSCODE_FILE_ROOT`,
   installs the exit gate (`InstallExitGate`) so the vanilla terminate path
   flushes tracked storage RPCs for up to 1500 ms before exiting, and imports
   `extensionHostProcess.js` in-process. The default path is single-process:
   there is no child spawn and no parent/child relay.

```mermaid
sequenceDiagram
    participant Cocoon as Cocoon Main.ts
    participant Pipe as pipe/socket
    participant EH as extensionHostProcess.js
    participant RPC as RPCProtocol
    participant Mountain as Mountain

    Cocoon->>Pipe: listen
    Note over Cocoon,Mountain: Vine.CocoonService gRPC on loopback (COCOON_GRPC_PORT, default 50052)
    Cocoon->>EH: import in-process
    EH->>Pipe: connect
    EH->>Cocoon: MessageType.Ready
    Cocoon->>EH: init data JSON
    EH->>Cocoon: MessageType.Initialized
    Cocoon->>RPC: new RPCProtocol
    Cocoon->>RPC: set MainContext handlers
    Cocoon->>EH: $initializeWorkspace / $initializeConfiguration / $acceptConfigurationChanged / $startExtensionHost
    Cocoon->>EH: $activateByEvent
    Mountain->>Cocoon: ProcessMountainRequest / SendMountainNotification
    Cocoon->>EH: reverse call via ExtHostContext proxy
```

---

## MainContext and ExtHostContext 🔌

`MainContext` handlers are classified by `Source/Protocol/MainContext.ts`:

| Handler                       | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$getInitialState`            | Forwards through the Relay hook to [Mountain][Mountain] ⛰️'s `getInitialState` route (the main-window state recorded from Tauri `Focused` events) and returns the recorded `{ isActive, isFocused }`; falls back to `{ isActive: true, isFocused: true }` only when no hook is registered, the route is unmapped, or the reply is not an object (`Native`)                                                                                                                                                                                                                                                                                                 |
| `$getTools` / `$getCommands`  | Forward through the Relay hook to [Mountain][Mountain] ⛰️'s `getTools`/`getCommands`; return `[]` only without a hook or when the route is unmapped (`Native`). `$getTools` records are normalized to the ext-host `id`/`modelDescription` DTO shape                                                                                                                                                                                                                                                                                                                                                                                                       |
| `$getExtension`               | Answers from the extension snapshot seeded by `Drive` (`ExtensionDescriptionOf`), or `null` when the id is not installed (`Native`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `$asBrowserUri`               | Echoes its argument (`Native`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `$logExtensionHostMessage`    | Prints `[exthost:console]` (`Native`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `Relay` (all other declared)  | Derived `Source/Protocol/MainContext/Inventory.ts` row (projected from the sole `Source/Protocol/Generated/MainThreadProtocol.ts` `MainThreadMethodRows` and `MainThreadShapeRows`): 89 shapes / 565 methods, 565 `Relay`, 0 `Upstream`. Forwards through `Source/Protocol/Relay.ts` `CreateRelay()` to [Mountain][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest` with the `x-vine-auth-token` metadata; failures record `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and propagate, except `-32601`/`Unimplemented`/`Method ... not found`, which record `Cocoon:MainContext:Relay:Passthrough:...` and resolve `undefined` |
| `Discard` (undeclared method) | Records `Cocoon:MainContext:Unknown:<surface>/$<method>` in the `Ledger` and resolves `undefined`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Upstream`                    | Reserved; 0 generated rows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

[Cocoon][Cocoon] 🦋 drives `ExtHostWorkspace`, `ExtHostConfiguration`, and
`ExtHostExtensionService` through `RPCProtocol` proxies
(`Source/Protocol/Drive.ts` `DriveCalls`: `$initializeWorkspace`,
`$initializeConfiguration`, `$acceptConfigurationChanged`,
`$startExtensionHost`, `$activateByEvent`; `DeltaCalls`: `$deltaExtensions`).
`Drive` seeds the extension snapshot, waits `LAND_DRIVE_DELAY_MS` (default `0`;
readiness is the `Initialized` handshake), starts with an empty workspace
(`null`) and empty configuration scopes, and keeps `autoStart` `false`. After
activation it applies `LAND_EXTENSION_DELTA_FILE` when that file exists. Gates:
`Test/MainContext.test.ts` (89 identifiers / 565 methods, generated
`MainThreadProtocol.ts` rows and digest, `DriveCalls`), `Test/Tiles.test.ts`,
`Test/MainContextReceipt.test.ts`, and `Test/Relay.test.ts`.

> [!NOTE]
>
> The hosted extension host inherits `process.env` plus `LAND_*`/`VSCODE_*`
> values; [Cocoon][Cocoon] 🦋 does not sandbox it.

---

## Reverse Bridge and [Vine][Vine] 🌿 Server 🔁

`Source/Protocol/Server.ts` exposes the inbound side of the [Vine][Vine] 🌿
contract:

- `Start()` binds a cleartext HTTP/2 (`node:http2`) server to
  `127.0.0.1:${COCOON_GRPC_PORT || 50052}` (port `0` is accepted; an invalid
  value throws `Cocoon:Server:Port:Invalid:<value>`). `Stop()` destroys open
  sessions and closes the server.
- Implemented paths under `/Vine.CocoonService`: `/ProcessMountainRequest`
  (unary `GenericRequest` -> `GenericResponse`), `/SendMountainNotification`
  (unary `GenericNotification` -> `Empty`), `/CancelOperation` (unary
  `CancelOperationRequest` -> `Empty`), and `/OpenChannelFromMountain`
  (bidirectional `Envelope` stream). Any other path answers `grpc-status 12`
  (UNIMPLEMENTED).
- The server checks the `x-vine-auth-token` metadata header against
  `VINE_AUTH_TOKEN` with a constant-time compare and answers `grpc-status 16`
  (UNAUTHENTICATED) on a mismatch. When `VINE_AUTH_TOKEN` is unset or empty, the
  check is skipped.
- The composition root installs handlers once per ext-host connection:
  `extensionHostMessage` notifications forward raw `{ data: number[] }` bytes to
  the ext-host sink; every other notification/request is dispatched through
  `Source/Protocol/Reverse.ts` once the RPC handshake captured `RPC` and
  `ExtHostContext`. Before the handshake, handlers answer
  `Cocoon:Server:UnmappedRequest/Notification:<method>`; after it, unmapped
  methods answer `Cocoon:Reverse:UnmappedRequest/Notification:<method>`.
- Every ext-host frame is relayed to [Mountain][Mountain] ⛰️ as
  `/Vine.MountainService/SendCocoonNotification` with method
  `extensionHostMessage` and parameter `{ data: number[] }`, over the same
  loopback HTTP/2 + route-policy client pattern as `Source/Protocol/Relay.ts`
  (`RelayAddress`, `VINE_AUTH_TOKEN`, `RouteFromEnv`/`PolicyOf`/`AllowsPeer`/
  `TLSEnabled`). Frames are serialized in arrival order; relay failures are
  logged without breaking the local `RunPort` path.

`Source/Protocol/Reverse.ts` dispatches reverse `cocoon:notify` /
`cocoon:request` methods onto the vanilla `ExtHostContext` proxies, backed by
the generated route table (`Source/Protocol/Generated/ReverseRoutes.ts`) and the
authored policy (`Source/Protocol/Generated/ReversePolicy.ts`). The dispatcher
covers webview messages/view state/disposal/resolution, progress cancellation,
configuration and workspace acceptance/deltas, activation and extension deltas,
tree interaction, SCM callbacks and history, debug
configuration/sessions/breakpoints, decorations, URI handling, tests, quick
input, the language-feature `$provide*`/`$prepare*`/resolve/release/inline
families, document/model metadata, file operations, terminal and extension
pseudoterminal routes, tasks, authentication, workspace trust, MCP state, status
bar and commands, search, tunnels, custom editors, and the
editor/selection/active-editor/tab flow owned by
`Source/Protocol/EditorFlow.ts`. `Source/Protocol/ReverseDefaults.ts` supplies
the buffer conversion (`SerializableObjectWithBuffers`, base64 payloads) and the
graceful lifecycle state machine. `$shutdown`, `extensionHost.close`, and
`extensionHost.reload` send the vanilla `MessageType.Terminate` frame so the
extension host deactivates extensions and flushes storage;
[Mountain][Mountain] ⛰️ owns the hard-kill timeout and any relaunch.
`extensionHostMessage` and the reverse `extensionHostMessage` relay remain the
only raw-frame paths.

```mermaid
flowchart LR
    Mountain -->|"ProcessMountainRequest / SendMountainNotification / CancelOperation / OpenChannelFromMountain"| Server["Source/Protocol/Server.ts<br/>Vine.CocoonService"]
    Server --> Reverse["Source/Protocol/Reverse.ts<br/>reverse dispatcher"]
    Reverse --> ExtHost["ExtHostContext proxies<br/>(vanilla extension host)"]
    ExtHost -->|"MainContext Relay"| Relay["Source/Protocol/Relay.ts"]
    Relay -->|"Vine.CocoonService/ProcessMountainRequest"| Mountain
    ExtHost -->|"extensionHostMessage frames"| Server
    Server -->|"Vine.MountainService/SendCocoonNotification"| Mountain
```

> [!NOTE]
>
> `CancelOperation` aborts the Cocoon-side handler wait and fires the
> per-request cancellation token; the vanilla `RPCProtocol` cancels ext-host
> proxy calls that received the token in final argument position. Calls without
> that token keep running until they settle or the extension host exits. The
> Cocoon-side server is cleartext HTTP/2 on loopback; TLS termination is
> [Mountain][Mountain] ⛰️'s responsibility.

---

## [Rest][Rest] ⛱️ Output Resolution 📦

[Rest][Rest] ⛱️ owns the compiled VS Code tree. [Cocoon][Cocoon] 🦋 only locates
it and imports the extension-host entry. `Source/Protocol/Rest.ts`
`ResolveOut()` tries, in order:

1. `LAND_VSCODE_OUT`
2. the `@codeeditorland/rest` package root + `Target/Microsoft/VSCode/out`
3. `Rest/Target/Microsoft/VSCode/out` relative to the working directory (and its
   parent) or the module location
4. the Static application candidate

If no candidate contains the compiled `extensionHostProcess.js` entry, startup
fails with `Rest output not found; set LAND_VSCODE_OUT` and the tried
candidates.

---

## Telemetry 📡

Telemetry is OTLP-only and opt-in for development. OTLP is the only telemetry
pipe.

- `Source/Telemetry/Configuration.ts` reads `Pipe` (default
  `http://127.0.0.1:4318`), `Emit`, `Capture`, and `NODE_ENV`.
- `Emit` is true only when `Emit` and `Capture` are true and
  `NODE_ENV !== "production"`; only `false`, `0`, `off`, and `""` count as false
  (case-insensitive), and `Capture=false` disables `Emit`.
- The telemetry overlay sets `Emit=false` and `Capture=false`; code fallbacks
  are `Emit=true` and `Capture=true`. `Trace` is read from the environment
  (empty when unset), and `Record` gates [Mountain][Mountain] ⛰️'s dev-log file
  sink, not an OTLP payload mirror.
- `Source/Telemetry/OTLPBridge.ts` POSTs one `resourceSpans` payload to
  `<Pipe>/v1/traces` with a 200 ms timeout, swallows failures, disables export
  for the process on the first failure, and never retries. `WithSpan` emits
  `<Name>` on success and `<Name>:error` on throw. Spans are not batched or
  flushed on exit.
- `Source/Hooks/Telemetry.ts` gates `Span`/`LogEvent` on
  `HooksEnabled("Telemetry")` and the `Emit` gate. `LogEvent` maps vanilla
  `MainThreadTelemetryShape` `$publicLog`/`$publicLog2` calls to a
  `maincontext.<Method>` span.
- Content bundles define `process.env.NODE_ENV` from the build environment
  (default `production` for non-dev builds) through
  `Source/Configuration/BundlePlan.ts`, so the gate is false in production
  bundles unless a dev define is used.

---

## Debug Server 🐞

`Source/Debug/Server.ts` is an HTTP inspection server for the
[Cocoon][Cocoon] 🦋 layer.

- It starts only when `DebugServer` selects `cocoon` or `both`.
- It binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`; `0` =
  ephemeral). `Ready()` resolves the actual bound port (and rejects
  `Debug:Server:NotStarted` / `Debug:Server:Listen:<code>`, clearing the
  instance on listen errors); `Stop()` resolves after `close()`.
- Routes: `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes`;
  `POST /execute`, `/command`. `/health` carries `bridge` from the registered
  health hook (`MainContext` and `Lifecycle` when wired by the composition root)
  and `build` from `Source/Configuration/Variants.ts` `Compiled()`.
- `RegisterHooks()` supplies `ListCommands`, `ExecuteCommand`, `ListExtensions`,
  and `Health`; without hooks the lists report `unavailable`.
- `/execute` evaluates JavaScript in the [Cocoon][Cocoon] 🦋 process with no
  isolation or timeout; it is a development tool.
- It has no production guard; the `DebugServer` value alone decides whether the
  listener starts.

---

## Logging 📝

- `Source/Services/Dev/Log.ts` writes `[DEV:<TAG>]` lines to stdout when `Trace`
  enables the tag (`all`/`short` enable every tag; `Trace` is read once at
  module load).
- `Source/Utility/Land/Fix/Log.ts` writes `[LandFix:<Tag>]` lines gated by
  `Mend` (`off`, `short` (default), `long`, or a comma-separated tag allowlist),
  with `DebugOnce`/`InfoOnce` deduplication.

---

## Build and Scripts 📦

- [Cocoon][Cocoon] 🦋 configuration lives under `Source/Configuration/`:
  `Source/Configuration/Route.ts` (route record and policy mirror),
  `Source/Configuration/Variants.ts` (content/hosting/transport variant tables),
  and `Source/Configuration/BundlePlan.ts` (bundle inputs and defines).
  `Source/prepublishOnly.sh` compiles `Source/Configuration` to `Configuration/`
  with `Rest Compile`.
- [Rest][Rest] ⛱️ is the one compiler and bundler: `Rest Compile` (OXC) compiles
  `Source/**/*.ts` to `Target/`, and `Rest Bundle` (Rolldown) produces the
  self-contained `Main`, `Child`, `Bridge`, and `Hooks` entries using
  `Configuration/BundlePlan.js`.
- `Source/prepublishOnly.sh` validates `LAND_COCOON_VARIANT`
  (`Main|Child|Bridge|Hooks|All`) and `LAND_COCOON_BUILD` (`Source|Bundle|Both`,
  default `Both`), compiles configuration, compiles source (unminified dev tree
  with source maps when `__DEV__` is true, minified otherwise), bundles the
  selected content variant(s), and removes generated declaration artifacts from
  `Configuration/Generated`.
- `Source/Run.sh` is the development entry: it compiles configuration and runs
  `Rest Watch --Input Source --Output Target`. `pnpm Run` maps to
  `sh Source/Run.sh`.
- `Source/Smoke.mjs` (`pnpm smoke`) builds every content variant, load-checks
  the outputs, runs the R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes against the
  bundled Main entry (`Target/Bootstrap/Implementation/Cocoon/Main.js`), and
  writes `Target/receipts/Build.json`.
- `pnpm run gate` = `pnpm test` (`vitest --run` over `Test/`, 20 files / 170
  tests, sequential `vitest.config.ts`) + `pnpm type-check`
  (`tsc --noEmit -p tsconfig.check.json`) + `pnpm smoke`.
- [Maintain][Maintain] 💪🏻 owns the build/update/format CLI
  (`Maintain Build --Profile <name>` / `--Variant <name>`); [Cocoon][Cocoon] 🦋
  keeps its own `Source/Run.sh`, `Source/prepublishOnly.sh`, and
  `Source/Smoke.mjs` scripts.

---

## Related Documentation 📖

- [README](./README.md) - documentation index and source map
- [DeepDive](./DeepDive.md) - module contracts and limits
- [VS Code Validation Checklist](./VsCodeValidationChecklist.md) - parity checks
- [Rest](https://github.com/CodeEditorLand/Rest/tree/Current/Documentation/GitHub/Architecture.md) ⛱️ -
  compiled VS Code tree owner
- [Mountain](https://github.com/CodeEditorLand/Mountain/tree/Current/Documentation/GitHub/Architecture.md) ⛰️ -
  native host and process supervisor
- [Grove](https://github.com/CodeEditorLand/Grove/tree/Current/Documentation/GitHub/Architecture.md) 🌳 -
  Rust/WASM extension host (`Provides: ["extension-host"]`, Wasmtime sandbox)
- [Vine](https://github.com/CodeEditorLand/Vine/tree/Current/Documentation/GitHub/Architecture.md) 🌿 -
  gRPC contract (loopback, token, optional TLS)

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
