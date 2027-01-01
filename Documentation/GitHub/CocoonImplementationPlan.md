# [Cocoon][Cocoon] 🦋 Integration Reference - [Wind][Wind] 🍃 and [Mountain][Mountain] ⛰️

[`Cocoon`][Cocoon] 🦋 is the Node.js extension-host Element of Land. It hosts
the vanilla VS Code extension host compiled by [`Rest`][Rest] ⛱️ in a single
process and connects that host to [`Mountain`][Mountain] ⛰️ through the
[`Vine`][Vine] 🌿 gRPC contract. This reference describes the integration
boundary: process and hosting selection, the extension-host handshake and
InitData, the [`Vine`][Vine] 🌿 routes in both directions, MainContext relay and
ExtHostContext reverse dispatch, configuration and variants, and failure and
restart behavior.

> [!IMPORTANT]
>
> This document is the historical integration reference for the
> [`Wind`][Wind] 🍃 and [`Mountain`][Mountain] ⛰️ boundary. The current design
> authority is [Architecture.md][Architecture] for the layer map, flows, and
> boundaries, and [DeepDive.md][DeepDive] for module contracts and limits. The
> unique material here (hosting/transport tables, InitData construction, failure
> mapping, graceful-shutdown matrix, environment reference, and test families)
> is kept and updated to the current source tree.

---

## Table of Contents 📑

1. [Integration Overview](#integration-overview)
2. [Process and Hosting](#process-and-hosting)
3. [Handshake and InitData](#handshake-and-initdata)
4. [Vine gRPC Contract](#vine-grpc-contract)
5. [MainContext Relay](#maincontext-relay)
6. [Reverse Dispatch and Drive](#reverse-dispatch-and-drive)
7. [Configuration and Variants](#configuration-and-variants)
8. [Failure and Restart](#failure-and-restart)
9. [Verification Gates](#verification-gates)
10. [Related Documentation](#related-documentation)

---

## Integration Overview 🧭

[`Cocoon`][Cocoon] 🦋 is the process that turns a compiled VS Code extension
host into a Land Element. [`Mountain`][Mountain] ⛰️ owns policy, state, the
health monitor, and process restart; [`Rest`][Rest] ⛱️ owns the compiled VS Code
tree; [`Wind`][Wind] 🍃 and [`Sky`][Sky] 🌌 own the UI and the channel bridge;
[`Cocoon`][Cocoon] 🦋 owns the hosting boundary and the two protocol directions
between them.

| Attribute               | Value                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------- |
| Language                | `TypeScript` on Node.js                                                             |
| Role                    | Node.js extension-host Element of Land                                              |
| Default process model   | Single Node process hosting `extensionHostProcess.js` in-process                    |
| Hosted code             | [`Rest`][Rest] ⛱️'s compiled VS Code tree (`@codeeditorland/rest` or a local build) |
| Extension-host RPC      | VS Code `RPCProtocol`, `MainContext`, `ExtHostContext`                              |
| Native link             | [`Vine`][Vine] 🌿 gRPC, loopback only, token-authenticated, optionally TLS-wrapped  |
| Policy owner            | [`Mountain`][Mountain] ⛰️ owns policy, state, health, and restart                   |
| Telemetry               | OTLP only, dev-opt-in                                                               |
| Diagnostics             | Loopback debug server on `DebugServerPortCocoon`                                    |
| Build and smoke scripts | `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`                     |
| Gates                   | `pnpm run gate` = test + type-check + smoke                                         |

```mermaid
graph LR
    WIND["Wind / Sky"] <-->|"Tauri IPC / Sky bridge"| MOUNTAIN["Mountain"]
    MOUNTAIN <-->|"Vine gRPC: loopback, token, optional TLS"| COCOON["Cocoon process"]
    COCOON <-->|"VS Code RPCProtocol over pipe/socket"| EXTHOST["extensionHostProcess.js from Rest"]
    REST["Rest compiled VS Code tree"] -->|"imported entry"| COCOON
```

> [!IMPORTANT]
>
> [`Cocoon`][Cocoon] 🦋 does not implement or translate the `vscode` API. The
> extension host implementation comes from [`Rest`][Rest] ⛱️;
> [`Cocoon`][Cocoon] 🦋 supplies process startup, handshake, InitData,
> MainContext handlers, ExtHostContext proxies, transport, telemetry,
> diagnostics, and build configuration.

### Boundaries

- [**Mountain**][Mountain] ⛰️ owns policy, state, and the health monitor. A
  crash in the hosted extension host exits the [`Cocoon`][Cocoon] 🦋 process;
  [`Mountain`][Mountain] ⛰️ restarts it.
- [**Rest**][Rest] ⛱️ owns the compiled VS Code tree, including
  `extensionHostProcess.js`, `RPCProtocol`, `MainContext`, and `ExtHostContext`.
- **[`Vine`][Vine] 🌿 gRPC** between [`Mountain`][Mountain] ⛰️ and
  [`Cocoon`][Cocoon] 🦋 is loopback-only, token-authenticated, and optionally
  TLS-wrapped. [`Cocoon`][Cocoon] 🦋's own gRPC server is cleartext HTTP/2; TLS
  termination is [`Mountain`][Mountain] ⛰️'s responsibility.
- **[`Wind`][Wind] 🍃 and [`Sky`][Sky] 🌌** own the UI and the channel bridge.
  [`Cocoon`][Cocoon] 🦋 does not render UI; window and dialog calls travel
  through [`Mountain`][Mountain] ⛰️.
- [**Grove**][Grove] 🌳 is the separate Rust/WASM extension host
  (`Provides: ["extension-host"]`, Wasmtime sandbox). It does not replace
  [`Cocoon`][Cocoon] 🦋's Node host for npm extensions.

---

## Process and Hosting ⚙️

`Source/Bootstrap/Implementation/Cocoon/Main.ts` is the composition root. It
resolves the [`Rest`][Rest] ⛱️ output, builds InitData, verifies the product and
packaging, starts the debug hook, selects hosting and transport, starts the
[`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server on the listener path,
listens on a named pipe or Unix socket (or wraps an inherited socket), runs the
handshake, and imports [`Rest`][Rest] ⛱️'s `extensionHostProcess.js` in the same
process. There is no default child spawn; the in-process path is the default,
and the Child, Worker, and Stdio variants remain available for explicit
selection.

### Hosting selection

`HostingPlan()` reads `HostingFor` and `HostingVariants` from
`Source/Configuration/Variants.ts`.

| Hosting row       | Mode                  | Selection                                               | Behavior                                                                                                                                                                                   |
| ----------------- | --------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CocoonInProcess` | `InProcess`           | Default; `R9`/`R32`/`InProcess` and `CocoonNode` routes | `Main.ts` imports `extensionHostProcess.js` in-process                                                                                                                                     |
| `CocoonChild`     | `Child`               | `LAND_EXTHOST_CHILD=1`                                  | `RunChild` sets the child environment and imports `extensionHostProcess.js`; no listener or RPC handlers                                                                                   |
| `WebWorker`       | [`Worker`][Worker] 🍩 | `WebWorker` route                                       | `RunWorker` hosts the upstream extension host in a `worker_threads` Worker over a MessagePort: browser `extensionHostWorker.js` original when present, else Node `extensionHostProcess.js` |
| `ServerChild`     | `External`            | `ServerNode` route                                      | The vanilla server owns the extension-host child; [`Cocoon`][Cocoon] 🦋 logs and returns                                                                                                   |
| `None`            | `None`                | `None` route                                            | No extension host on the route; [`Cocoon`][Cocoon] 🦋 logs and returns                                                                                                                     |
| `WASM`            | `Unsupported`         | `GroveWASM` route                                       | Refused with `Cocoon:Hosting:WASM:Unsupported`                                                                                                                                             |

> [!NOTE]
>
> `WebWorker` requires `Transport.Mode === "MessagePort"`; any other transport
> throws `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`.
> `ResolveWorkerEntry` selects the upstream browser `extensionHostWorker.js`
> original when the Rest output carries it (flavor `ExtensionHostWorker`) and
> hosts it behind the thin `BrowserWorkerSource` DOM-worker shim; otherwise it
> hosts the Node `extensionHostProcess.js` original. `IndexedDB`/`caches` are
> not provided under Node `worker_threads`.

### Transport selection

`TransportPlan()` and `SocketSource()` live in `Source/Protocol/Socket.ts`.

| Transport row     | Mode          | Selection                                                                                | Behavior                                                                                 |
| ----------------- | ------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `Pipe`            | `Listen`      | `LAND_EXTHOST_TRANSPORT=Pipe` or route transport `TauriIPC`/`TauriEvents`/`TauriChannel` | Named pipe on Windows or Unix socket elsewhere; `LAND_EXTHOST_SOCKET` overrides the path |
| `Bridge`          | `Listen`      | `LAND_EXTHOST_TRANSPORT=Bridge` or route transport `Bridge`                              | Same listener, used by the Bridge content variant                                        |
| `InheritedSocket` | `InheritedFd` | `LAND_EXTHOST_TRANSPORT=InheritedSocket` or route transport `ServerWS`                   | Wraps `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected socket with no listener       |
| `MessagePort`     | `MessagePort` | `LAND_EXTHOST_TRANSPORT=MessagePort`                                                     | Worker `MessageChannel`; requires `WebWorker` hosting                                    |
| `Stdio`           | `Stdio`       | `LAND_EXTHOST_TRANSPORT=Stdio` or route transport `WsDirect`/`WebSocketDirect`           | Length-prefixed frames over child stdin/stdout with a MessagePort shim                   |

> [!WARNING]
>
> A `MessagePort` transport with any hosting other than `WebWorker` throws
> `Cocoon:Transport:MessagePort:IncompatibleHosting:<name>`. A non-socket plan
> passed to `SocketSource` throws `Cocoon:Transport:<Name>:NotSocket` before any
> socket is opened.

### Startup sequence

1. `HostingPlan()` selects hosting. `Unsupported` throws before any socket or
   import; `External` and `None` log and return.
2. `ResolveOut()` locates the [`Rest`][Rest] ⛱️ output and requires
   [`Rest`][Rest] ⛱️'s `extensionHostProcess.js` entry. A missing output throws
   `Rest output not found; set LAND_VSCODE_OUT`.
3. `BuildInitData(Out)` reads `LAND_INIT_DATA_FILE` when
   [`Mountain`][Mountain] ⛰️ supplies it, otherwise synthesizes the payload.
   `VerifyCommit` and `VerifyPackaging` run before any extension code.
4. `NewLedger()` creates the MainContext ledger, the debug health hook is
   registered, and `StartDebug()` starts the loopback inspection server when
   `DebugServer` selects the [`Cocoon`][Cocoon] 🦋 layer.
5. `TransportPlan()` and `SocketSource()` select the transport. `Pipe` and
   `Bridge` call `Listen`; `InheritedSocket` wraps the inherited descriptor;
   [`Worker`][Worker] 🍩 and `Stdio` branch to their own hosting entries.
6. For the listener path, `StartServer()` starts the [`Cocoon`][Cocoon] 🦋
   [`Vine`][Vine] 🌿 gRPC server on `127.0.0.1:${COCOON_GRPC_PORT || 50052}`. A
   server start failure is logged.
7. The listener accepts the extension-host connection. `HandleConnection` builds
   a `PersistentProtocol` and `NodeSocket`, attaches the ext-host sink, installs
   [`Mountain`][Mountain] ⛰️ handlers once, and runs `RunPort` for the
   handshake.
8. After the handshake, `StartHost` resets Relay state and the lifecycle cell,
   registers MainContext handlers through `RegisterBridge`, creates the reverse
   dispatcher with `CreateReverse`, and starts `Drive`.
9. `Main.ts` sets the extension-host environment and imports [`Rest`][Rest] ⛱️'s
   `extensionHostProcess.js` in-process. `InstallExitGate` is installed before
   that import so the host's terminate path flushes storage before exit.

```mermaid
sequenceDiagram
    participant Main as Cocoon Main.ts
    participant Pipe as pipe/socket
    participant Server as Vine gRPC server
    participant EH as extensionHostProcess.js
    participant RPC as RPCProtocol

    Main->>Pipe: listen
    Main->>Server: Start on 127.0.0.1:COCOON_GRPC_PORT
    Main->>EH: import in-process
    EH->>Pipe: connect
    EH->>Main: MessageType.Ready
    Main->>EH: InitData JSON
    EH->>Main: MessageType.Initialized
    Main->>RPC: new RPCProtocol
    Main->>RPC: RegisterBridge + CreateReverse
    Main->>EH: Drive workspace, configuration, extension service
    EH-->>Server: ext-host frames relayed as extensionHostMessage
```

**`Source/Bootstrap/Implementation/Cocoon/Main.ts`**

```ts
process.env["LAND_VSCODE_OUT"] = Out;
if (Pipe) process.env["VSCODE_EXTHOST_IPC_HOOK"] = Pipe;
process.env["VSCODE_PARENT_PID"] = String(process.pid);
(globalThis as any)._VSCODE_FILE_ROOT = Out;

InstallExitGate();

await import(
	pathToFileURL(
		path.join(Out, "vs/workbench/api/node/extensionHostProcess.js"),
	).href
);
```

> [!NOTE]
>
> The hosted extension host inherits `process.env` plus the `LAND_*` and
> `VSCODE_*` values [`Cocoon`][Cocoon] 🦋 sets. [`Cocoon`][Cocoon] 🦋 does not
> sandbox the hosted process.

---

## Handshake and InitData 🤝

`Source/Protocol/Handshake.ts` defines a one-way state machine: `wait-ready` ->
`wait-initialized` -> `rpc`. `Source/Bootstrap/Implementation/Cocoon/Port.ts`
runs that state machine over a `MessagePortLike` transport and creates the
`RPCProtocol` from [`Rest`][Rest] ⛱️'s output modules.

| Phase              | Trigger                   | Action                                                     |
| ------------------ | ------------------------- | ---------------------------------------------------------- |
| `wait-ready`       | `MessageType.Ready`       | `SendInitData()` once; advance to `wait-initialized`       |
| `wait-initialized` | `MessageType.Initialized` | `StartRPC()` once; advance to `rpc`                        |
| `rpc`              | Any further message       | Forward to the RPC listeners; no handshake hook runs again |

Out-of-order and duplicate messages are ignored. A positive `TimeoutMs` arms one
timer when the handshake is created; it is cleared when the handshake reaches
`rpc` or is disposed. `DefaultHandshakeTimeoutMs` is 30000. `RunPort` closes a
stalled handshake with `[cocoon] Cocoon:Handshake:Timeout:<ms>ms`;
`TimeoutMs: 0` disables the timer.

```mermaid
sequenceDiagram
    participant EH as extensionHostProcess.js
    participant Port as Protocol/Handshake + Port
    participant RPC as RPCProtocol
    participant Bridge as MainContext / Reverse

    EH->>Port: MessageType.Ready
    Port->>EH: InitData JSON
    EH->>Port: MessageType.Initialized
    Port->>RPC: new RPCProtocol
    Port->>Bridge: Start(RPC, MainContext, ExtHostContext)
    Bridge->>EH: $initializeWorkspace / $initializeConfiguration
    Bridge->>EH: $acceptConfigurationChanged / $startExtensionHost / $activateByEvent
```

### InitData construction

`Source/Protocol/InitData.ts` exports `BuildInitData`, `NormalizeInitData`,
`ScanExtensions`, `ReadInitDataFile`, `VerifyCommit`, `VerifyPackaging`, and the
normalizers. `BuildInitData(Out)` is the entry point.

| Source                | Behavior                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `LAND_INIT_DATA_FILE` | When set and the file exists, `ReadInitDataFile` parses and normalizes it; `BuildInitData` returns it through `ResolveInitDataEnvironment`                                                                                     |
| Synthesized payload   | Otherwise `ResolveProduct(Out)`, `ScanExtensions(Out)`, and the storage/log roots build the payload                                                                                                                            |
| Extensions            | `LAND_EXTENSION_DIRS` (comma-separated) or the [`Rest`][Rest] ⛱️ output's extensions directory or the parent directory's extensions directory; manifests need `name`, `publisher`, and `version`; ids are `<publisher>.<name>` |
| Storage               | `LAND_STORAGE_HOME` defaults to `os.tmpdir()/land-exthost-storage`; creates `globalStorage` and `workspaceStorage`                                                                                                             |
| Logs                  | `LAND_LOGS_DIR` defaults to `os.tmpdir()/land-exthost-logs`; creates the directory                                                                                                                                             |
| Language              | `ResolveLanguage` checks configured locale, `VSCODE_NLS_CONFIG`, `VSLANG`, `LC_ALL`, `LANG`, then defaults to `en`                                                                                                             |
| URI scheme            | `ResolveURIScheme` checks `ProductURLProtocol`, product `urlProtocol`, then defaults to `fiddee`                                                                                                                               |
| Workspace             | `InitData.workspace` defaults to `null`; `Drive` initializes the ext host from it                                                                                                                                              |
| Configuration         | `InitData.landConfiguration` is normalized; scopes are empty when [`Mountain`][Mountain] ⛰️ does not supply it                                                                                                                 |
| Activation            | `LAND_ACTIVATE_EVENT` defaults to `*`; `autoStart` is false so `Drive` owns the single start call                                                                                                                              |

| Default field              | Value                                        | Reason                                                        |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| `autoStart`                | `false`                                      | `Drive` owns the single start call                            |
| `uiKind`                   | `1`                                          | Desktop UI                                                    |
| `workspace`                | `null`                                       | Empty workspace unless [`Mountain`][Mountain] ⛰️ supplies one |
| `remote.isRemote`          | `false`                                      | Local extension host                                          |
| `version`                  | product / `ProductVersion` / `1.118.0`       | [`Rest`][Rest] ⛱️ product identity                            |
| `commit`                   | product / `ProductCommit` / `dev`            | [`Rest`][Rest] ⛱️ product identity                            |
| `quality`                  | product / `ProductQuality` / `stable`        | [`Rest`][Rest] ⛱️ product identity                            |
| `appName`                  | `nameLong` / `nameShort` / [`Land`][Land] 🏞️ | Product display name                                          |
| `environment.appLanguage`  | `ResolveLanguage()`                          | Matches [`Mountain`][Mountain] ⛰️'s language resolution       |
| `environment.appUriScheme` | `ResolveURIScheme(Product)`                  | Matches [`Mountain`][Mountain] ⛰️'s scheme resolution         |

```ts
const File = process.env["LAND_INIT_DATA_FILE"];

if (File && fs.existsSync(File)) {
	const FileProduct = ResolveProduct(Out);

	return ResolveInitDataEnvironment(
		ReadInitDataFile(FileProduct),
		FileProduct,
		Lifecycle,
	);
}
```

> [!NOTE]
>
> When [`Mountain`][Mountain] ⛰️ supplies `LAND_INIT_DATA_FILE`, that payload is
> authoritative. [`Cocoon`][Cocoon] 🦋 parses it, normalizes extension
> identifiers, URIs, environment fields, and configuration, and forces
> `autoStart` off so `Drive` remains the single start point.

### Verification

- `VerifyCommit` reads the [`Rest`][Rest] ⛱️ product and throws
  `Cocoon:InitData:VersionMismatch:<init>:<product>` when both commits are
  non-empty and differ.
- `VerifyPackaging` requires `type: "module"` and, when `main` is set, an out
  directory entry. Errors are `Cocoon:Packaging:Esm:<file>:type=<value>` and
  `Cocoon:Packaging:Main:<file>:<main>`.
- `NormalizeInitData` converts an `extensions` array into the vanilla
  `{ allExtensions, myExtensions, activationEvents, versionId }` shape and
  normalizes workspace, configuration, and environment URIs.

---

## [Vine][Vine] 🌿 gRPC Contract 🔌

The [`Vine`][Vine] 🌿 contract has two independent HTTP/2 links.
[`Cocoon`][Cocoon] 🦋's `Source/Protocol/Relay.ts` dials
[`Mountain`][Mountain] ⛰️ for MainContext calls; [`Cocoon`][Cocoon] 🦋's
`Source/Protocol/Server.ts` listens for [`Mountain`][Mountain] ⛰️'s reverse
calls. The Relay client and the server's outgoing notification path apply the
route policy from `Source/Configuration/Route.ts`; the server validates the
token.

| Direction                                          | Route                                          | Shape                                       | Purpose                                                                |
| -------------------------------------------------- | ---------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| [`Mountain`][Mountain] ⛰️ -> [`Cocoon`][Cocoon] 🦋 | `/Vine.CocoonService/ProcessMountainRequest`   | Unary `GenericRequest` -> `GenericResponse` | Reverse request to ExtHostContext or lifecycle                         |
| [`Mountain`][Mountain] ⛰️ -> [`Cocoon`][Cocoon] 🦋 | `/Vine.CocoonService/SendMountainNotification` | Unary `GenericNotification` -> `Empty`      | Reverse notification                                                   |
| [`Mountain`][Mountain] ⛰️ -> [`Cocoon`][Cocoon] 🦋 | `/Vine.CocoonService/CancelOperation`          | Unary `CancelOperationRequest` -> `Empty`   | Cancel a pending request with CANCELED                                 |
| [`Mountain`][Mountain] ⛰️ -> [`Cocoon`][Cocoon] 🦋 | `/Vine.CocoonService/OpenChannelFromMountain`  | Bidirectional `Envelope` stream             | Channel requests and notifications through the same handler boundaries |
| [`Cocoon`][Cocoon] 🦋 -> [`Mountain`][Mountain] ⛰️ | `/Vine.CocoonService/ProcessMountainRequest`   | HTTP/2 POST                                 | MainContext `Relay` calls                                              |
| [`Cocoon`][Cocoon] 🦋 -> [`Mountain`][Mountain] ⛰️ | `/Vine.MountainService/SendCocoonNotification` | HTTP/2 POST                                 | Ext-host frames as `extensionHostMessage`                              |

### [Cocoon][Cocoon] 🦋 [Vine][Vine] 🌿 server

`Source/Protocol/Server.ts` starts a cleartext HTTP/2 server bound to
`127.0.0.1:${COCOON_GRPC_PORT || 50052}`. Calling `Start()` while a server is
active returns the active server; `Stop()` destroys open sessions and resolves
after close.

- `ProcessMountainRequest` calls the installed `HandleMountainRequest` handler
  with the per-request cancellation token and encodes its JSON result into
  `GenericResponse.Result`.
- `SendMountainNotification` calls `HandleMountainNotification`.
- `CancelOperation` cancels the matching in-flight handler with `grpc-status 1`
  (CANCELED) when the request identifier is still pending; otherwise it is
  acknowledged as a no-op.
- `OpenChannelFromMountain` dispatches embedded requests and notifications
  through the same handler boundaries and replies with response envelopes.
- Any other path answers `grpc-status 12` (UNIMPLEMENTED). Every stream ends
  with trailers carrying `grpc-status` and an encoded `grpc-message`.

Authentication uses the `x-vine-auth-token` metadata header compared in constant
time with `VINE_AUTH_TOKEN`. When the variable is set, a missing or mismatched
header answers trailers-only `grpc-status 16` (UNAUTHENTICATED). When the
variable is unset or empty, the loopback listener accepts any caller.

> [!WARNING]
>
> [`Cocoon`][Cocoon] 🦋's gRPC server is cleartext HTTP/2. TLS termination is
> [`Mountain`][Mountain] ⛰️'s responsibility, and when `VINE_AUTH_TOKEN` is
> unset the loopback transport is the only boundary.

`Main.ts` installs handlers once per ext-host connection:

- `extensionHostMessage` notifications decode `{ data: number[] }` and forward
  raw bytes to the ext-host sink with `SendToExtHost`. A missing sink answers
  `Cocoon:Server:ExtHost:Unavailable`.
- Before the RPC handshake, other notifications and requests answer
  `Cocoon:Server:UnmappedNotification:<method>` and
  `Cocoon:Server:UnmappedRequest:<method>`.
- After the handshake, other calls go to the `Source/Protocol/Reverse.ts`
  dispatcher.
- Ext-host frames delivered to the sink are relayed to [`Mountain`][Mountain] ⛰️
  as `/Vine.MountainService/SendCocoonNotification` with method
  `extensionHostMessage` and parameter `{ data: number[] }`.
  [`Mountain`][Mountain] ⛰️ relays that shape to the renderer as
  `cocoon:extensionHostReply`.

### [Cocoon][Cocoon] 🦋 Relay client

`Source/Protocol/Relay.ts` exports `CreateRelay`, `RelayAddress`, `RelayMethod`,
`RelayParameters`, the codec helpers, and the capture helpers.

`RelayAddress()` returns `LAND_MOUNTAIN_GRPC` when set (a full `host:port` or a
URL with the scheme stripped), otherwise `MOUNTAIN_GRPC_HOST` (default
`127.0.0.1`) plus `MOUNTAIN_GRPC_PORT` (default `50051`).

Before any socket, `CreateRelay` applies the route policy:

- `Disabled` rejects `Relay:Policy:Disabled:<route>`.
- A non-loopback host on a loopback, bridge, or disabled route rejects
  `Relay:Address:non_loopback:<host>`.
- A missing token rejects `Relay:Policy:Token:missing:<route>`.
- A route with `TLS: "Required"` while `MOUNTAIN_ENABLE_TLS` is disabled rejects
  `Relay:Policy:TLSRequired:<route>`.
- A `Remote` route without a readable `MOUNTAIN_TLS_CA` rejects
  `Relay:Policy:CaMissing:<route>` or `Relay:Policy:CaUnreadable:<path>`.

The client opens an HTTP/2 session to `http://<RelayAddress()>` or `https://`
when `MOUNTAIN_ENABLE_TLS` is truthy, POSTs
`/Vine.CocoonService/ProcessMountainRequest` with
`content-type: application/grpc`, `te: trailers`, and the per-session
`x-vine-auth-token` from `VINE_AUTH_TOKEN`, and resolves the JSON `Result`
bytes. An error frame, non-zero `grpc-status`, connect error, or timeout rejects
with an explicit `Relay:<kind>:<detail>` error.

The default timeout is 5 seconds; `$showMessage` uses 300 seconds so a UI action
or dismissal can complete. `Options.Timeout` overrides both.

```mermaid
sequenceDiagram
    participant Ext as Extension host
    participant MC as Protocol/MainContext
    participant Relay as Protocol/Relay
    participant Mountain as Mountain Vine server

    Ext->>MC: MainThread*Shape/$method
    MC->>MC: Classify
    alt Native
        MC->>Ext: bootstrap reply
    else Relay
        MC->>Relay: CreateRelay hook
        Relay->>Mountain: POST /Vine.CocoonService/ProcessMountainRequest
        Mountain-->>Relay: GenericResponse.Result
        Relay-->>MC: result
        MC-->>Ext: result
    else Unmapped
        MC-->>Ext: undefined + Passthrough reason
    end
```

---

## MainContext Relay 🧭

> [!NOTE]
>
> This section describes the generated MainContext table and the Relay path.
> Reply routing (`Source/Protocol/Reply.ts` `ResolveReplyDisposition`) now
> decides whether a route answers, refuses with `NoRendererSink`, or forwards;
> see [Architecture.md][Architecture] and [DeepDive.md][DeepDive] for the
> current contract.

`Source/Protocol/MainContext.ts` classifies every method on [`Rest`][Rest] ⛱️'s
`MainContext` surfaces. The generated table in
`Source/Protocol/Generated/MainThreadProtocol.ts` (Maintain Codegen
`MainThreadProtocol`, the owner of the Cocoon table) is the authority for the
identifier and method set: 89 shape rows over 86 shapes and 565 method rows,
every declared method `Relay`, and 0 `Upstream` rows. The six authored
`NativeHandlers` entries are an override on top of that table, so runtime
classification yields 6 `Native` methods and 559 `Relay` methods.

| Kind       | Source                                                                  | Behavior                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Native`   | `NativeHandlers` authored override (6 entries)                          | Runs the [`Cocoon`][Cocoon] 🦋 handler. `$getCommands`, `$getTools`, and `$getInitialState` forward through the active Relay hook to [`Mountain`][Mountain] ⛰️; `$getExtension` answers from the Drive snapshot; `$asBrowserUri` echoes its argument; `$logExtensionHostMessage` logs                                                      |
| `Relay`    | Generated row kind in `Source/Protocol/Generated/MainThreadProtocol.ts` | Calls the Relay hook and returns the result unchanged. An unmapped `-32601`, `Unimplemented`, or `Method ... not found` rejection records `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and resolves `undefined`; other failures record `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and propagate |
| `Upstream` | Reserved; 0 rows                                                        | Records `Cocoon:MainContext:Upstream:<surface>/$<method>` and resolves `undefined`                                                                                                                                                                                                                                                         |
| `Discard`  | Undeclared method                                                       | Records `Cocoon:MainContext:Unknown:<surface>/$<method>` and resolves `undefined`                                                                                                                                                                                                                                                          |

### Native bootstrap replies

| Key                                                          | Behavior                                                                                                                                                                                                                   |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ExtHostRPC/MainThreadCommandsShape/$getCommands`            | Forwards to [`Mountain`][Mountain] ⛰️'s `getCommands` route; answers `[]` when no Relay hook is registered, the route is unmapped, or the reply is not an array                                                            |
| `ExtHostRPC/MainThreadLanguageModelToolsShape/$getTools`     | Forwards to [`Mountain`][Mountain] ⛰️'s `getTools` route and normalizes tool records; answers `[]` without a hook, when unmapped, or when the reply has no tool list                                                       |
| `ExtHostRPC/MainThreadWindowShape/$getInitialState`          | Forwards to [`Mountain`][Mountain] ⛰️'s `getInitialState` route and normalizes `{ isActive, isFocused }`; falls back to `{ isActive: true, isFocused: true }` only without a hook, when unmapped, or on a non-object reply |
| `ExtHostRPC/MainThreadExtensionServiceShape/$getExtension`   | Answers from the extension snapshot seeded by `Drive`; `null` for an unknown id or before seeding                                                                                                                          |
| `ExtHostRPC/MainThreadExtensionServiceShape/$asBrowserUri`   | Echoes its argument                                                                                                                                                                                                        |
| `ExtHostRPC/MainThreadConsoleShape/$logExtensionHostMessage` | Prints the message to the console                                                                                                                                                                                          |

```ts
const NativeHandlers = {
	"ExtHostRPC/MainThreadCommandsShape/$getCommands": ...,
	"ExtHostRPC/MainThreadConsoleShape/$logExtensionHostMessage": ...,
	"ExtHostRPC/MainThreadExtensionServiceShape/$asBrowserUri": ...,
	"ExtHostRPC/MainThreadExtensionServiceShape/$getExtension": ...,
	"ExtHostRPC/MainThreadLanguageModelToolsShape/$getTools": ...,
	"ExtHostRPC/MainThreadWindowShape/$getInitialState": ...,
};
```

### Ledger and registration

`RegisterMainContext(RPC, MainContext, Ledger?, Relay?, Telemetry?, Classifier?)`
registers one proxy handler per identifier. Every method call resolves through
`Classify` or the optional `Classifier` override. `RegisterBridge` in
`Source/Bridge/MainContext.ts` is the handler wiring used by `Main.ts` and the
`Bridge` content variant; it owns no classification or transport logic itself.

`Main.ts` wraps `CreateRelay()` in `TrackedRelay`, which counts in-flight
`MainThreadStorageShape` RPCs (`$setValue`, `$initializeExtensionStorage`,
`$registerExtensionStorageKeysToSync`) so the exit gate can flush storage before
exit. The same wiring passes a telemetry hook that records
`$publicLog`/`$publicLog2` calls through `Source/Hooks/Telemetry.ts`.

The `Ledger` keeps per-kind call counts, per-surface rows, and recorded reasons.
`Snapshot(Ledger)` returns plain JSON for the debug server, which exposes it at
`bridge.MainContext` on `/health`.

> [!IMPORTANT]
>
> MainContext method names must stay identical to [`Rest`][Rest] ⛱️'s output
> `MainContext`. `Test/MainContext.test.ts` proves 89 identifiers and 565 `$`
> methods against the Maintain Codegen `MainThreadProtocol` generated table and
> its digest.

### Reply and binary handling

- `RelayMethod` maps `<Shape>/$method` to [`Mountain`][Mountain] ⛰️'s canonical
  wire name: dialogs to `UserInterface.Show*`, file-system calls to `fs.*`,
  commands to
  `executeCommand`/`registerCommand`/`unregisterCommand`/`getCommands`,
  terminals to `$terminal:*`/`Terminal.*`, tree views to `$tree:*`/`tree.*`,
  webviews to `$webview:*`/`webview.*`, SCM/QuickDiff to `$scm:*`, status bar to
  `$statusBar:*`, output to `output.*`, workspace to
  `Workspace.*`/`saveAll`/`findFiles`/`findTextInFiles`, and configuration to
  `Configuration.Update`.
- `RelayParameters` normalizes positional argument arrays into the object
  payloads [`Mountain`][Mountain] ⛰️'s request atoms expect.
- `DecodeDropFileData` revives base64, byte-array, or buffer-shaped replies into
  [`Rest`][Rest] ⛱️'s `VSBuffer` for tree drop data and language-feature
  file-data resolvers.
- `EncodeWebviewPostMessage` base64-encodes trailing `VSBuffer` arguments for
  `webview.postMessage`; `EncodeChatBuffers` does the same for chat request and
  response payloads.
- `RegisterShowTextDocumentResolver` maps a `showTextDocument` reply to the
  ext-host editor id that `ExtHostEditors.showTextDocument` expects, or
  `undefined` for a null, unsuccessful, or error reply.

---

## Reverse Dispatch and Drive 🔁

The reverse direction has two parts: `Drive` initializes the hosted extension
host at startup, and `Reverse` dispatches Mountain/Sky calls into the
`ExtHostContext` proxies after the handshake.

### Drive

`Source/Protocol/Drive.ts` declares five drive calls and one delta call.

| Call                          | Shape                     | Purpose                                                              |
| ----------------------------- | ------------------------- | -------------------------------------------------------------------- |
| `$initializeWorkspace`        | `ExtHostWorkspace`        | Seeds the workspace from `InitData.workspace` (`null` when absent)   |
| `$initializeConfiguration`    | `ExtHostConfiguration`    | Initializes configuration from `InitData.landConfiguration` or empty |
| `$acceptConfigurationChanged` | `ExtHostConfiguration`    | Sends the initial change `{ keys: [], overrides: [] }`               |
| `$startExtensionHost`         | `ExtHostExtensionService` | Starts the extension host with `InitData.extensions`                 |
| `$activateByEvent`            | `ExtHostExtensionService` | Activates `LAND_ACTIVATE_EVENT` (default `*`) with kind `0`          |
| `$deltaExtensions`            | `ExtHostExtensionService` | Applies `LAND_EXTENSION_DELTA_FILE` after activation when present    |

`Drive(RPC, ExtHostContext, InitData, Delay?, Clock?, Signal?)` seeds the
MainContext extension snapshot with `SetExtensionSnapshot`, waits `Delay`
milliseconds (default `LAND_DRIVE_DELAY_MS` or `LatencyBudgets.DriveDefaultMs`
= 0) through the injected `Clock`, then initializes workspace and configuration,
sends the initial configuration change, starts the extension host, and activates
the event. `ConfigurationData`, `ConfigurationInspect`,
`ApplyConfigurationChange`, `ExtensionDelta`, and `ApplyExtensionDelta` expose
the same data shapes for runtime updates.

> [!NOTE]
>
> Activation kind is fixed at `0` and `autoStart` stays `false`. Readiness is
> the `Initialized` handshake: `RunPort` creates `RPCProtocol` and calls
> `StartHost` only after `Initialized`, and `StartHost` calls `MarkExtHostReady`
> before `Drive`. The vanilla extension host sends `Initialized` before
> constructing `ExtensionHostMain`/`RPCProtocol`, registers its `ExtHost*`
> actors synchronously in the following microtask, and upstream sends
> `$initializeConfiguration` immediately at that point with no settle wait.
> `LAND_DRIVE_DELAY_MS` remains an explicit diagnostic override; an aborted
> `Signal` cancels the wait before any RPC call.

### Reverse tables

`Source/Protocol/Reverse.ts` exports `CreateReverse`, `DispatchRequest`,
`DispatchNotification`, `ReverseRegistry`, `ReverseRequests`, and
`ReverseNotifications`. The runtime dispatch tables are derived from the
generated `ReverseRoutes` rows and keyed by the method name
[`Mountain`][Mountain] ⛰️ or [`Sky`][Sky] 🌌 passes to `cocoon:notify` or
`cocoon:request` (the row and key counts are the generated `ReverseRoutes.ts`
exports: 345 notifications and 336 requests over 677 distinct routes, 681 rows,
after `Maintain Codegen Reverse`); the generated `ReverseProtocol.ts` proxies
and shapes and the generated `ReverseAdapters.ts` rows supply the transparent
marshalling contract for every route row.

| Reverse family       | Representative keys                                                                                                                                                                                                              | Target proxies                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Webview              | `webview.message`, `webview.dispose`, `webview.viewState`, `webview.resolveView`, `webview.deserialize`                                                                                                                          | `ExtHostWebviews`, `ExtHostWebviewPanels`, `ExtHostWebviewViews`                        |
| Configuration        | `configuration.changed`, `configuration.change`, `$acceptConfigurationChanged`, `$initializeConfiguration`                                                                                                                       | `ExtHostConfiguration`                                                                  |
| Workspace            | `$deltaWorkSpaceFolders`, `$acceptWorkspaceData`                                                                                                                                                                                 | `ExtHostWorkspace`                                                                      |
| Extension activation | `$activateByEvent`, `$activate`, `$deltaExtensions`                                                                                                                                                                              | `ExtHostExtensionService`                                                               |
| Editor flow          | `$acceptModelAdded`/`$acceptModelChanged`/`$acceptModelRemoved`, `$acceptDocumentsAndEditorsDelta`, `$acceptVisibleEditorsChanged`, `$acceptEditorTabModel`, `$acceptTabOperation`, selection/options/visible ranges/diff events | `ExtHostDocuments`, `ExtHostDocumentsAndEditors`, `ExtHostEditors`, `ExtHostEditorTabs` |
| Language             | `$provide*`, `$prepare*`, `$resolve*`, `$release*`, inline-completion lifecycle                                                                                                                                                  | `ExtHostLanguageFeatures` and related language proxies                                  |
| Tree and SCM         | `tree.handleDrag`, `tree.handleDrop`, `tree.releaseDragOperation`, `scm.*`                                                                                                                                                       | `ExtHostTreeViews`, `ExtHostSCM`                                                        |
| Terminal and task    | `$acceptTerminal*`, `$acceptProcess*`, `ExtHostTaskService$*`                                                                                                                                                                    | `ExtHostTerminalService`, `ExtHostTerminalShellIntegration`, `ExtHostTaskService`       |
| Debug and testing    | Debug session and DAP routes, `ExtHostTesting$*`, test-runner routes                                                                                                                                                             | `ExtHostDebugService`, `ExtHostTesting`                                                 |
| Notebook             | Notebook serializer, status-bar, cell routes                                                                                                                                                                                     | `ExtHostNotebook` and notebook proxies                                                  |
| Workbench and UI     | Custom-editor routes, workbench callbacks, authentication/MCP, quick input, progress, tree-view callbacks                                                                                                                        | `ExtHostCustomEditors`, `ExtHostAuthentication`, `ExtHostQuickInput`, `ExtHostProgress` |
| File system          | `fs.*`, `$onFileEvent`, file-operation notifications                                                                                                                                                                             | `ExtHostFileSystemEventService`                                                         |

`DispatchRequest` looks up `ReverseRequests[Method]`; a missing route throws
`gRPCError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")`. A missing
notification route answers the analogous `UnmappedNotification` error.

```ts
const Route = ReverseRequests[Method];

if (!Route) {
	throw new gRPCError(
		gRPCStatus.NotFound,
		`Cocoon:Reverse:UnmappedRequest:${Method}`,
	);
}
```

```mermaid
sequenceDiagram
    participant Mountain as Mountain / Sky
    participant Server as Protocol/Server
    participant Reverse as Protocol/Reverse
    participant Ext as ExtHostContext proxies

    Mountain->>Server: cocoon:request / cocoon:notify
    Server->>Reverse: DispatchRequest / DispatchNotification
    Reverse->>Reverse: look up ReverseRequests / ReverseNotifications
    Reverse->>Ext: proxy call
    Ext-->>Reverse: result
    Reverse-->>Server: JSON result
    Server-->>Mountain: GenericResponse.Result
```

### Per-dispatcher state

`CreateReverse(RPC, ExtHostContext)` creates one dispatcher per ext-host
connection. State is per dispatcher: configuration and its canonical signature,
workspace, document/editor/tab mirrors (`State.EditorFlow`), terminal mirror,
task mirror, webview mirror, and quick-input mirror. A new `CreateReverse`
starts with empty mirrors. Relay's process-wide provider and quick-input capture
remains the fallback for handles a dispatcher has not seen.

`Source/Protocol/EditorFlow.ts` keeps one full-state mirror per dispatcher and
enforces these transitions:

- `DocumentOpened` -> `EditorAttached` -> `Active` -> `PropertiesChanged` ->
  `EditorDetached`.
- Document metadata: `DocumentOpen` -> `LanguageChanged` / `ReadonlyChanged` /
  `EncodingChanged` / `DirtyChanged` -> `DocumentClosed`.
- An editor id exists in the mirror and was announced through `addedEditors`
  before properties, position, or diff events reach `ExtHostEditors`.
- Removing a document detaches its editors in the same delta and clears a
  removed active editor with `newActiveEditor: null`.

`Source/Protocol/ReverseDefaults.ts` supplies buffer conversion, the vanilla
`MessageType.Terminate` send, the lifecycle cell, and storage-call tracking used
by `Main.ts`.

> [!NOTE]
>
> `$shutdown`, `extensionHost.close`, and `extensionHost.reload` send the
> vanilla `MessageType.Terminate` frame through the Cocoon-side RPC protocol, so
> `extensionHostProcess` runs `ExtensionHostMain.terminate` and deactivates each
> extension once. A duplicate notification while the host is terminating returns
> without a second frame. [`Mountain`][Mountain] ⛰️ owns the hard-kill timeout
> and any relaunch after `extensionHost.reload`.

---

## Configuration and Variants 🎛️

`Source/Configuration/Variants.ts` derives content/build variants from the
shared `BundleTarget` and hosting/transport rows from the generated FeatureCore
profiles and `BridgePolicy`; it also owns the selection functions.
`Source/Configuration/Route.ts` mirrors [`Vine`][Vine] 🌿's route record and
policy table.

### Content variants and build modes

| Variant  | Entry                                             | Output                                                  | Role                                                                               |
| -------- | ------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `Main`   | `Source/Bootstrap/Implementation/Cocoon/Main.ts`  | `Target/Bootstrap/Implementation/Cocoon/Main.js`        | Full sidecar composition root                                                      |
| `Child`  | `Source/Bootstrap/Implementation/Cocoon/Child.ts` | `Target/Bootstrap/Implementation/Cocoon/Child/Child.js` | Extension-host child only (`LAND_EXTHOST_CHILD=1`)                                 |
| `Bridge` | `Source/Bridge/MainContext.ts`                    | `Target/Bridge/MainContext.js`                          | Generated MainContext handlers forwarding Relay calls to [`Mountain`][Mountain] ⛰️ |
| `Hooks`  | `Source/Hooks/Telemetry.ts`                       | `Target/Hooks/Telemetry.js`                             | Optional Telemetry, Debug, and DevLog hooks                                        |

| Build mode | Output                                                   |
| ---------- | -------------------------------------------------------- |
| `Source`   | Unminified per-file development output under `Target/**` |
| `Bundle`   | Minified single-file bundle                              |
| `Both`     | Default; source build followed by the bundle build       |

`ContentVariant(Env?)` selects `LAND_COCOON_VARIANT` when it names
`Main`/`Child`/`Bridge`/`Hooks`; otherwise `Child` when `LAND_EXTHOST_CHILD=1`;
otherwise `Bridge` when the route policy or route transport is `Bridge`;
otherwise `Main`. `BuildMode(Env?)` selects `LAND_COCOON_BUILD` when it names
`Bundle`/`Source`; otherwise `Bundle` for `NODE_ENV=production` or
`Bundle=true`; otherwise `Source`.

### Route record and policy

`RouteFromEnv` reads `LandRoute` (else `LandProfile` mapped through
`ProfilePresets`, else `Sidecar`), `LandShell`, `LandWorkbench`,
`LandExtensionHost`, `LandTransport`, and `LandCompile`. Sidecar defaults are
`Sidecar`, `Tauri`, `Static`, `CocoonNode`, `TauriIPC`, and
`Static,ExtensionHost`.

| Table             | Rows | Purpose                                                                        |
| ----------------- | ---- | ------------------------------------------------------------------------------ |
| `RoutePolicies`   | 80   | Every named route and its `Disabled`, `Loopback`, `Bridge`, or `Remote` policy |
| `ProfilePresets`  | 39   | Build profile to route preset mapping                                          |
| `Overlays`        | 13   | `.env.Land.*` overlay to implied preset mapping                                |
| `MountainPresets` | 23   | Canonical [`Mountain`][Mountain] ⛰️ route preset rows                          |

`PolicyOf(Record)` uses the named row first, then infers from dimensions:
`Workbench=Server` or `ExtensionHost=None|WebWorker|GroveWASM` selects
`Disabled`; `Workbench=RemoteWeb` selects `Remote`; `Transport=Bridge` selects
`Bridge`; everything else selects `Loopback`. `AllowsPeer(Policy, Host)` always
allows loopback and allows non-loopback only for a `Remote` policy with
`TLS: "Required"` and `!LoopbackOnly`. `TLSEnabled()` reads
`MOUNTAIN_ENABLE_TLS` (`1`, `true`, `yes`, or `on`).

### Environment reference

| Variable                                                                          | Used by                      | Meaning                                                                                 |
| --------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------- |
| `LAND_COCOON_VARIANT`                                                             | build and content selection  | `Main` (default), `Child`, `Bridge`, or `Hooks`; the build script also accepts `All`    |
| `LAND_COCOON_BUILD`                                                               | build mode                   | `Source`, `Bundle`, or `Both` (default; `BuildMode` reads `Source`/`Bundle`)            |
| `LAND_EXTHOST_CHILD`                                                              | hosting selection            | `1` selects `CocoonChild`                                                               |
| `LAND_EXTHOST_TRANSPORT`                                                          | transport selection          | Explicit transport name; otherwise `TransportFor` maps the route transport              |
| `LandRoute` / `LandProfile`                                                       | route record                 | Named route or build profile; `Sidecar` is the fallback                                 |
| `LandShell`, `LandWorkbench`, `LandExtensionHost`, `LandTransport`, `LandCompile` | route dimensions             | Route record fields mirrored from [`Vine`][Vine] 🌿                                     |
| `LAND_MOUNTAIN_GRPC`                                                              | Relay client                 | Full [`Mountain`][Mountain] ⛰️ `host:port` or URL; overrides host and port              |
| `MOUNTAIN_GRPC_HOST` / `MOUNTAIN_GRPC_PORT`                                       | Relay client                 | Defaults `127.0.0.1` and `50051`                                                        |
| `COCOON_GRPC_PORT`                                                                | [`Vine`][Vine] 🌿 server     | [`Cocoon`][Cocoon] 🦋 listener port; default `50052` on `127.0.0.1`                     |
| `VINE_AUTH_TOKEN`                                                                 | Relay and server             | Per-request `x-vine-auth-token`; when unset the server accepts loopback callers         |
| `MOUNTAIN_ENABLE_TLS` / `MOUNTAIN_TLS_CA`                                         | Relay client                 | Enable HTTPS and supply the CA for `Remote` routes                                      |
| `LAND_INIT_DATA_FILE`                                                             | InitData                     | Mountain-supplied init payload; used when the file exists                               |
| `LAND_EXTENSION_DIRS`                                                             | InitData                     | Comma-separated extension roots                                                         |
| `LAND_STORAGE_HOME` / `LAND_LOGS_DIR`                                             | InitData                     | Storage and log roots; default under the OS temporary directory                         |
| `LAND_ACTIVATE_EVENT`                                                             | Drive                        | Activation event; default `*`                                                           |
| `LAND_DRIVE_DELAY_MS`                                                             | Drive                        | Delay before drive calls; default `0` (`LatencyBudgets.DriveDefaultMs`)                 |
| `LAND_EXTENSION_DELTA_FILE`                                                       | Drive                        | JSON extension delta applied after activation                                           |
| `LAND_VSCODE_OUT`                                                                 | [`Rest`][Rest] ⛱️ resolution | Explicit [`Rest`][Rest] output path; preferred over every derived candidate             |
| `LAND_EXTHOST_SOCKET`                                                             | Socket                       | Explicit named pipe or Unix socket path                                                 |
| `LAND_EXTHOST_FD` / `VSCODE_EXTHOST_FD`                                           | Inherited socket             | Inherited socket descriptor                                                             |
| `DebugServer` / `DebugServerPortCocoon`                                           | Debug server                 | Select `cocoon` or `both`; port default `9934`, `0` = ephemeral                         |
| `Trace` / `Mend`                                                                  | Logging                      | `[DEV:<TAG>]` tag filter and `[LandFix:<Tag>]` mode or tag allowlist                    |
| `Emit`, `Capture`, `Pipe`, `Record`                                               | Telemetry and logging        | OTLP gate, collector URL, and [`Mountain`][Mountain] ⛰️ dev-log file sink gate          |
| `LAND_COCOON_HOOKS`                                                               | Hooks                        | `none` or a comma-separated subset of `Telemetry`, `Debug`, `DevLog`; unset enables all |

> [!NOTE]
>
> `.env.Land.Telemetry` is the sample telemetry overlay. It sets
> `Pipe=http://127.0.0.1:4318`, `Emit=false`, `Capture=false`, `Trace=`, and
> `Record=0`. `Record` gates [`Mountain`][Mountain] ⛰️'s dev-log file sink, not
> an OTLP payload mirror. The OTLP exporter is active only when
> `Emit && Capture` and `NODE_ENV !== "production"`.

---

## Failure and Restart 🛡️

### Crash and restart ownership

The default in-process host runs [`Rest`][Rest] ⛱️'s extension host inside the
[`Cocoon`][Cocoon] 🦋 process. An extension-host crash exits the
[`Cocoon`][Cocoon] 🦋 process; [`Mountain`][Mountain] ⛰️'s health monitor owns
restart. The `CocoonChild` entry and the `Stdio` transport are explicit variants
for a separately hosted extension host; they are not the default path.

`Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts` supplies the parity
helpers used by the child and stdio paths: `ExitCodeName`, `TerminationBudgetMs`
(5000 ms), `ReconnectionGraceMs` (reads `VSCODE_RECONNECTION_GRACE_TIME`,
default 0), `WatchParent`, and `TerminateChild`. `TerminateChild` schedules
`SIGKILL` after the termination budget and clears the timer when the child
exits.

### Graceful shutdown

| Route or signal           | Behavior                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `$shutdown`               | Moves `Running` to `ShutdownRequested`, sends `MessageType.Terminate`, and lets the ext host deactivate once              |
| `extensionHost.close`     | Same graceful terminate path as `$shutdown`                                                                               |
| `extensionHost.reload`    | Moves `Running` to `Reloading`, sends `MessageType.Terminate`, and lets [`Mountain`][Mountain] ⛰️ relaunch after exit     |
| Duplicate terminate route | Returns without a second terminate frame while the host is already terminating                                            |
| `SIGINT` / `SIGTERM`      | Calls transport cleanup (stops the [`Vine`][Vine] 🌿 server and removes the socket file on the listener path) and exits 0 |
| `LAND_SHIM_EXIT_AFTER_MS` | Test hook: schedules cleanup and a clean exit after the configured delay                                                  |

The lifecycle cell in `Source/Protocol/ReverseDefaults.ts` records
`Running -> ShutdownRequested|Reloading -> Deactivating -> Flushed -> Exited`,
plus `Reattached` for a new session after exit. `StartHost` resets the cell and
Relay state for each protocol session. The debug `/health` payload exposes
`Lifecycle` beside `MainContext`.

```mermaid
stateDiagram-v2
    [*] --> Running
    Running --> ShutdownRequested: $shutdown / extensionHost.close
    Running --> Reloading: extensionHost.reload
    ShutdownRequested --> Deactivating
    Reloading --> Deactivating
    Deactivating --> Flushed
    Flushed --> Exited
    Exited --> Reattached: new session
    Reattached --> Running
```

### Exit gate and storage flush

`InstallExitGate()` wraps `process.exit` before `extensionHostProcess.js` is
imported, because the ext host captures `nativeExit` at module load. When the
lifecycle cell is terminating, the gate waits for
`WaitForExtensionHostStorageFlush(1500)` and then marks the host `Flushed` and
`Exited` before calling the native exit. A timeout logs
`[cocoon] ext-host storage flush timed out after 1500 ms before exit` and still
exits. A non-terminate exit, such as a crash or a transport loss, bypasses the
gate.

> [!NOTE]
>
> The exit gate covers the in-process `CocoonInProcess` path. `Child`, `Stdio`,
> and [`Worker`][Worker] 🍩 entries keep their own termination budgets because
> they import `extensionHostProcess.js` from their own entry modules.

### Failure mapping

| Failure                                     | Surface                                          | Result                                                                       |
| ------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------- |
| [`Mountain`][Mountain] ⛰️ route unmapped    | MainContext `Relay`                              | Records `Passthrough` and resolves `undefined`                               |
| Relay policy violation                      | MainContext `Relay`                              | Rejects with `Relay:Policy:*` or `Relay:Address:*`                           |
| Reverse method unmapped                     | `Source/Protocol/Reverse.ts`                     | `Cocoon:Reverse:UnmappedRequest:<method>` or `UnmappedNotification:<method>` |
| Request before handshake                    | `Source/Protocol/Server.ts`                      | `Cocoon:Server:UnmappedRequest:<method>` or `UnmappedNotification:<method>`  |
| Handshake timeout                           | `Source/Bootstrap/Implementation/Cocoon/Port.ts` | Logs `[cocoon] Cocoon:Handshake:Timeout:<ms>ms` and closes the port          |
| Missing [`Rest`][Rest] ⛱️ output            | `Source/Protocol/Rest.ts`                        | Throws `Rest output not found; set LAND_VSCODE_OUT`                          |
| Missing token when `VINE_AUTH_TOKEN` is set | `Source/Protocol/Server.ts`                      | `UNAUTHENTICATED` (grpc-status 16)                                           |
| Token unset                                 | `Source/Protocol/Server.ts`                      | Loopback listener accepts the caller                                         |

---

## Verification Gates ✅

`pnpm run gate` runs three gates in order: `pnpm run test`,
`pnpm run type-check`, and `pnpm run smoke`.

| Gate       | Command                                                   | What it covers                                                                                                |
| ---------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Tests      | `pnpm test` (`vitest --run`)                              | `Test/**/*.test.ts` suites (46 test files); sequential runner with 15 s timeouts in `vitest.config.ts`        |
| Type check | `pnpm type-check` (`tsc --noEmit -p tsconfig.check.json`) | `Source`                                                                                                      |
| Smoke      | `pnpm smoke` (`node Source/Smoke.mjs`)                    | Builds every content variant, load-checks outputs, runs route smokes, and writes `Target/receipts/Build.json` |

| Test family                                                                                                                  | Proves                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Test/MainContext.test.ts`, `Test/MainContextReceipt.test.ts`                                                                | Generated `MainThreadProtocol.ts` table consistency, 89 identifiers / 565 methods, classification, deterministic receipt, DriveCalls |
| `Test/Tiles.test.ts`                                                                                                         | Tile rows, evidence, and unique ids                                                                                                  |
| `Test/Reverse.test.ts`, `Test/Protocol/ReverseRoutes.test.ts`, `Test/Protocol/ReverseAudit.test.ts`                          | Reverse table mappings, route facts, and audit coverage                                                                              |
| `Test/Relay.test.ts`, `Test/RelayIntegration.test.ts`                                                                        | Relay policy, codec, and local HTTP/2 integration                                                                                    |
| `Test/Handshake.test.ts`, `Test/Socket.test.ts`                                                                              | Handshake phases and transport selection                                                                                             |
| `Test/InitData.test.ts`                                                                                                      | InitData normalization and defaults                                                                                                  |
| `Test/RouteParity.test.ts`, `Test/Variants.test.ts`                                                                          | Route policy parity and variant selection                                                                                            |
| `Test/ReverseDefaults.test.ts`                                                                                               | Lifecycle transitions, buffer conversion, and storage tracking                                                                       |
| `Test/Boundary.test.ts`, `Test/Markers.test.ts`, `Test/Latency.test.ts`, `Test/DropFileData.test.ts`, `Test/Runtime.test.ts` | Boundary markers, latency budgets, drop-file data, and runtime behavior                                                              |

The smoke script exercises route smokes R1, R2, R3, R4, R5, R10, R30, R31, and
R33 against the bundled `Main.js`.

---

## Related Documentation 📖

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Implementation Summary][CocoonImplementationSummary] - subsystem map and
  capabilities
- [Source Reference][SourceRefactoringPlan] - module map and data flow
- [Source Conventions][RefactoringStrategy] - file, naming, and ownership rules
- [Batch and Ownership Map][RefactoringBatchPlan] - module groupings and change
  boundaries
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
