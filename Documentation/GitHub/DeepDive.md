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

# [**Cocoon**][Cocoon] 🦋&#x2001;Deep Dive&#x2001;

[Cocoon][Cocoon] 🦋 is the single-process Node host for the vanilla VS Code
extension host compiled by [Rest][Rest] ⛱️. It is deliberately thin: it owns
startup, the IPC listener, the `Ready`/`Initialized` handshake, `MainContext`
handlers, the reverse bridge, the Cocoon-side [Vine][Vine] 🌿 gRPC server, and
the small set of telemetry, logging, diagnostic, and build modules around that
host.

---

## Table of Contents 📑

1. [Core Architecture Principles](#core-architecture-principles)
2. [Source Tree](#source-tree)
3. [Process and Transport Boundaries](#process-and-transport-boundaries)
4. [Telemetry and Diagnostics](#telemetry-and-diagnostics)
5. [Related Documentation](#related-documentation)

---

## Core Architecture Principles 🧭

| Principle                              | Description                                                                                                                                                                                                                                                        | Key Components                                                                                          |
| :------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ |
| **Single process (default)**           | The process that owns the pipe/socket imports `extensionHostProcess.js`; the default `CocoonInProcess` route has no child spawn or parent/child relay. `CocoonChild`, `WebWorker`, and `Stdio` are opt-in hosting variants.                                        | `Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Source/Configuration/Variants.ts`                    |
| **Vanilla host**                       | Extensions run against Microsoft's compiled extension host from [Rest][Rest] ⛱️, not a local API reimplementation                                                                                                                                                  | `ResolveOut`, `RPCProtocol`, `MainContext`, `ExtHostContext`                                            |
| **[Rest][Rest] ⛱️ owns compiled code** | [Rest][Rest] produces `Target/Microsoft/VSCode/out`; [Cocoon][Cocoon] 🦋 only resolves and imports it                                                                                                                                                              | `@codeeditorland/rest`, `LAND_VSCODE_OUT`                                                               |
| **Minimal bridge**                     | [Cocoon][Cocoon] 🦋 classifies every `MainContext` method (6 authored `Native` bootstrap replies, Maintain Codegen `MainThreadProtocol` generated `Relay` by default with `Upstream` reserved, explicit `Discard` for unknown) and drives `ExtHostContext` proxies | `Source/Protocol/MainContext.ts`, `Source/Protocol/Drive.ts`                                            |
| **Reverse bridge**                     | Mountain/Sky calls dispatch onto `ExtHostContext` proxies through generated route tables; the Cocoon-side `Vine.CocoonService` server exposes the inbound side                                                                                                     | `Source/Protocol/Reverse.ts`, `Source/Protocol/Server.ts`, `Source/Protocol/Generated/ReverseRoutes.ts` |
| **Dev-opt-in telemetry**               | OTLP spans only; disabled in production and by `Emit`/`Capture`; OTLP is the only telemetry pipe                                                                                                                                                                   | `Source/Telemetry/OTLPBridge.ts`, `Source/Telemetry/Configuration.ts`                                   |
| **[Cocoon][Cocoon] 🦋 scripts**        | [Cocoon][Cocoon] keeps `Source/Run.sh`, `Source/prepublishOnly.sh`, and `Source/Smoke.mjs`; [Maintain][Maintain] 💪🏻 owns the build/update/format CLI                                                                                                               | `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`                                         |

---

## Source Tree 🌳

The Element has these top-level source entries:

```text
Source/
+-- Bootstrap/Implementation/Cocoon/
|   +-- Main.ts            composition root
|   +-- Port.ts            RunPort: shared Ready/InitData/Initialized/RPC handshake
|   +-- Hosting.ts         HostingPlan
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
|   +-- MainContext/ Relay/ Reverse/ Drive/   implementation subfolders
+-- Bridge/MainContext.ts  RegisterBridge (Relay-forwarding handlers)
+-- Configuration/
|   +-- Route.ts           route record + Vine/Mountain policy mirror
|   +-- Variants.ts        derived build/hosting/transport variant projection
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
Source/Protocol/Generated/MainThreadProtocol.ts  Maintain Codegen table
Test/                                     vitest gates (20 files / 170 tests)
vitest.config.ts                          sequential runner, 15 s timeouts
tsconfig.check.json                       type-check project
```

### Source/Bootstrap/Implementation/Cocoon/Main.ts

`Source/Bootstrap/Implementation/Cocoon/Main.ts` is a composition root over the
protocol boundaries:

- `Source/Protocol/Rest.ts` `ResolveOut()` walks `LAND_VSCODE_OUT`,
  `@codeeditorland/rest`'s `Target/Microsoft/VSCode/out`, and the relative
  [Rest][Rest] ⛱️ and Static application candidates until it finds the compiled
  `extensionHostProcess.js` entry.
- `HostingPlan()` selects `CocoonInProcess` (default), `CocoonChild`,
  `WebWorker`, `ServerChild` (External), `None`, or an unsupported
  `WASM`/unknown name that throws before any socket. `External` and `None` log
  and return.
- `Source/Protocol/InitData.ts` `BuildInitData()` reads `LAND_INIT_DATA_FILE`
  and normalizes it when present; otherwise it scans `LAND_EXTENSION_DIRS` (or
  the resolved extensions root), creates `globalStorage`, `workspaceStorage`,
  and log directories under `LAND_STORAGE_HOME`/`LAND_LOGS_DIR` (or temp
  defaults), and returns the init payload. `VerifyCommit` and `VerifyPackaging`
  check version and module packaging. The composition root creates the `Ledger`
  and registers the debug health hooks (`Lifecycle` and `MainContext`).
- `TransportPlan()` selects `Pipe`/`Bridge` (listen), `InheritedSocket`
  (inherited fd), `MessagePort` (WebWorker), or `Stdio`.
- In Listen mode, `Source/Protocol/Socket.ts` `Listen()` creates the Windows
  named pipe or Unix socket, `StartServer()` starts the Cocoon-side
  [Vine][Vine] 🌿 gRPC server on `127.0.0.1:${COCOON_GRPC_PORT || 50052}`, and
  `SIGINT`/`SIGTERM` cleanup stops the server and closes the listener.
- `HandleConnection` loads `PersistentProtocol`, `NodeSocket`, and `VSBuffer`
  from the [Rest][Rest] ⛱️ output, wraps the accepted socket, attaches the
  ext-host sink (`AttachExtHost`), installs the [Mountain][Mountain] ⛰️ handlers
  (`SetMountainHandlers`), and runs `RunPort` over the connection.
- `RunPort` uses `Source/Protocol/Handshake.ts` `CreateHandshake()` for the
  `Ready` -> `Initialized` -> RPC sequence; on `Initialized` it creates
  `RPCProtocol` and calls `StartHost`, which resets the process-wide Relay
  capture and lifecycle, registers `MainContext` handlers (`RegisterMainContext`
  through `Source/Bridge/MainContext.ts` + `Ledger`), creates the
  `Source/Protocol/Reverse.ts` dispatcher, and calls `Drive` to initialize
  workspace/configuration, start the extension host, and activate events.
- The composition root wraps `CreateRelay()` with storage tracking for
  `MainThreadStorageShape` `$setValue`/`$initializeExtensionStorage`/
  `$registerExtensionStorageKeysToSync`, and passes `Source/Hooks/Telemetry.ts`
  `LogEvent` as the telemetry hook. `InstallExitGate()` replaces `process.exit`
  before the extension host import so the vanilla terminate path first awaits
  `WaitForExtensionHostStorageFlush(1500)`, marks `Flushed`/`Exited`, and then
  exits.
- The process sets `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK` (when a listener
  owns the pipe), `VSCODE_PARENT_PID`, and `_VSCODE_FILE_ROOT`, then imports
  `extensionHostProcess.js` in-process. The default path has no child spawn and
  no parent/child relay.

> [!NOTE]
>
> Because hosting is in-process by default, an extension-host crash exits the
> [Cocoon][Cocoon] 🦋 process. [Mountain][Mountain] ⛰️'s health monitor owns
> restart.

### Source/Protocol/MainContext.ts

`Source/Protocol/MainContext.ts` registers a proxy for every `MainContext` entry
and classifies each call through `Classify(Name, Method)`:

- `Native` (6 bootstrap replies, authored override): `$getInitialState` forwards
  through the active Relay hook to [Mountain][Mountain] ⛰️'s `getInitialState`
  route (the real main-window state recorded from Tauri `Focused` events) and
  answers `{ isActive, isFocused }` from that reply, falling back to
  `{ isActive: true, isFocused: true }` only when no hook is registered, the
  route is unmapped, or the reply is not an object; `$getTools`/`$getCommands`
  forward through the active Relay hook to [Mountain][Mountain] ⛰️'s
  `getTools`/`getCommands` routes and answer `[]` only when no hook is
  registered or the route is unmapped (`$getTools` records are normalized to the
  ext-host `id`/`modelDescription` DTO shape); `$getExtension` answers from the
  extension snapshot seeded by `Drive` (`ExtensionDescriptionOf`), or `null`
  when the id is not installed; `$asBrowserUri` echoes its first argument;
  `$logExtensionHostMessage` prints `[exthost:console]`.
- `Relay` (from the Maintain Codegen MainThreadProtocol generated
  `Source/Protocol/Generated/MainThreadProtocol.ts`; every declared method is
  `Relay` by default and `Upstream` is reserved): 89 shapes / 565 methods, 565
  `Relay`, 0 `Upstream`. Forwards through `Source/Protocol/Relay.ts`
  `CreateRelay()` to [Mountain][Mountain] ⛰️'s loopback gRPC
  `Vine.CocoonService/ProcessMountainRequest` with the `x-vine-auth-token`
  metadata; evidence is `Rest:extHost.protocol:<key>`. A rejection records
  `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and propagates,
  except [Mountain][Mountain] ⛰️'s
  `-32601`/`Unimplemented`/`Method ... not found` (records
  `Cocoon:MainContext:Relay:Passthrough:...` and resolves `undefined`).
- `Discard` (undeclared method): records
  `Cocoon:MainContext:Unknown:<surface>/$<method>` and resolves `undefined`.
- `Ledger`: per-kind call counts (`Native`, `Relay`, `Upstream`, `Discard`),
  per-surface rows and recorded reasons; `Snapshot(Ledger)` returns plain JSON
  for the debug server and gates.

Gates: `Test/MainContext.test.ts` proves the generated table (89 shapes / 565
methods, `RELAY_COUNT` 565, `UPSTREAM_COUNT` 0, `DIGEST`) against the Maintain
Codegen `MainThreadProtocol.ts` tables and the derived inventory;
`Test/Relay.test.ts` proves the gRPC wire codec/headers/error mapping;
`Test/MainContextReceipt.test.ts` proves the deterministic receipt from the
generated tables; `Test/Tiles.test.ts` proves the tile table.

### Source/Protocol/Relay.ts and Source/Protocol/Server.ts

`Source/Protocol/Relay.ts` owns the outbound `MainContext` transport:

- `RelayAddress()` resolves `LAND_MOUNTAIN_GRPC` when set, else
  `MOUNTAIN_GRPC_HOST` (default `127.0.0.1`) + `MOUNTAIN_GRPC_PORT` (default
  `50051`).
- Route policy comes from `Source/Configuration/Route.ts`: `RouteFromEnv`,
  `PolicyOf`, `AllowsPeer`, and `TLSEnabled`. `CreateRelay()` rejects a disabled
  route (`Relay:Policy:Disabled:<route>`), a non-loopback host
  (`Relay:Address:non_loopback:<host>`), a missing token
  (`Relay:Policy:Token:missing:<route>`), a required TLS route with TLS disabled
  (`Relay:Policy:TLSRequired:<route>`), and a Remote route without a readable
  `MOUNTAIN_TLS_CA` (`Relay:Policy:CaMissing:<route>` /
  `Relay:Policy:CaUnreadable:<path>`).
- Each call opens an HTTP/2 session to `http://<RelayAddress()>` (or `https://`
  when `MOUNTAIN_ENABLE_TLS` is truthy), POSTs
  `/Vine.CocoonService/ProcessMountainRequest` with
  `content-type: application/grpc`, `te: trailers`, and the per-session
  `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN`, and resolves the JSON
  `Result` bytes. Error frames, non-zero `grpc-status`, connect errors, and
  timeouts reject with explicit `Relay:<kind>:<detail>` errors. The default
  timeout is 5 s; `$showMessage` uses 300 s.
- `RelayMethod` maps `<Shape>/$<method>` to [Mountain][Mountain] ⛰️'s canonical
  wire names (dialogs, file system, commands, terminal, tree views, webviews,
  SCM, QuickDiff, status bar, output, workspace, configuration, and
  ambiguous-name fallbacks). `RelayParameters` normalizes positional ext-host
  arguments into [Mountain][Mountain] ⛰️'s object payloads.
- Provider and UI captures: decoration, URI-handler, and task-provider
  registrations; quick-input and testing event queues for [Sky][Sky] 🌌; local
  quick-open answers; `showTextDocument` editor-id resolution through
  `EditorFlow`; base64 encoding for webview `$postMessage` buffers and chat
  buffers; `DecodeDropFileData` revival of `VSBuffer` replies.
  `ResetRelayState()` clears every process-wide capture and pending promise when
  a new session starts or a port closes.
- Codec/framing wrappers use the shared proto3 codec in
  `@codeeditorland/wind/Target/Transport/Codec.js`; no generated protobuf
  runtime is used.

`Source/Protocol/Server.ts` owns the inbound [Vine][Vine] 🌿 service:

- `Start()` binds a cleartext HTTP/2 server to
  `127.0.0.1:${COCOON_GRPC_PORT || 50052}`; `Stop()` destroys sessions and
  closes the server. `PortNumber()` accepts `0` and throws
  `Cocoon:Server:Port:Invalid:<value>` for an invalid value.
- Paths under `/Vine.CocoonService`: `/ProcessMountainRequest` (unary
  `GenericRequest` -> `GenericResponse`), `/SendMountainNotification` (unary
  `GenericNotification` -> `Empty`), `/CancelOperation` (unary
  `CancelOperationRequest` -> `Empty`), and `/OpenChannelFromMountain`
  (bidirectional `Envelope` stream). Other paths answer `grpc-status 12`
  (UNIMPLEMENTED).
- The `x-vine-auth-token` header is compared against `VINE_AUTH_TOKEN` with a
  constant-time compare; mismatches answer `grpc-status 16` (UNAUTHENTICATED).
  When the token is unset or empty, the check is skipped.
- `SetMountainHandlers` installs the request/notification handlers;
  `extensionHostMessage` notifications forward raw `{ data: number[] }` bytes to
  the ext-host sink (`SendToExtHost`), while every other call is dispatched
  through `Source/Protocol/Reverse.ts` after the handshake. Before the
  handshake, handlers answer
  `Cocoon:Server:UnmappedRequest/Notification:<method>`; after it, unmapped
  methods answer `Cocoon:Reverse:UnmappedRequest/Notification:<method>`.
- Every ext-host frame is relayed to [Mountain][Mountain] ⛰️ as
  `/Vine.MountainService/SendCocoonNotification` with method
  `extensionHostMessage` and parameter `{ data: number[] }`; frames are
  serialized in arrival order and relay failures are logged without breaking the
  local ext-host connection.
- `CancelOperation` aborts the Cocoon-side handler wait with CANCELED and fires
  the request's cancellation token; a token passed to the vanilla proxy in final
  argument position is upgraded by `RPCProtocol` to a real cancellation token.
  Notifications and calls without that token keep running. TLS termination is
  [Mountain][Mountain] ⛰️'s responsibility.

### Source/Protocol/Reverse.ts and Source/Protocol/EditorFlow.ts

`Source/Protocol/Reverse.ts` builds a stateful dispatcher for
`cocoon:notify`/`cocoon:request` calls from Mountain/Sky:

- `CreateReverse(RPC, ExtHostContext)` returns `{ Request, Notification }`;
  `Request` returns the JSON text for `GenericResponse.Result`, and
  `Notification` resolves after the proxy call. `ParseParameters` treats empty
  input as `undefined` and invalid JSON as
  `Cocoon:Reverse:InvalidJSON:<method>`. Unknown methods throw
  `gRPCError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")` or
  `gRPCError(Unimplemented, "Cocoon:Reverse:UnmappedNotification:<method>")`;
  known-method failures are wrapped as
  `gRPCError(Internal, "Cocoon:Reverse:Failed:<method>:<detail>")`.
- Route tables are generated (`Source/Protocol/Generated/ReverseRoutes.ts`) from
  the authored policy (`Source/Protocol/Generated/ReversePolicy.ts`), the
  [Rest][Rest] ⛱️ protocol facts, and the Mountain/Vine sender scan.
  `Maintain Codegen Reverse` regenerates the table;
  `Test/Protocol/ReverseRoutes.test.ts` and `Test/Protocol/ReverseAudit.test.ts`
  prove parity and policy coverage.
- The dispatcher covers webview messages/view state/disposal/resolution,
  `progress.cancel`, configuration and workspace acceptance/deltas, activation
  and extension deltas, tree drag/drop and interaction, SCM callbacks/history,
  debug configuration/sessions/breakpoints, decorations, URI handling, tests,
  quick input, the `$provide*`/`$prepare*`/resolve/release/inline
  language-feature families, document/model metadata, file operations, terminal
  and extension pseudoterminal routes, tasks, authentication, workspace trust,
  MCP state, status bar and commands, search, tunnels, custom editors, and the
  editor/selection/active-editor/tab flow.
- `Source/Protocol/EditorFlow.ts` keeps one `EditorFlowState` per `ReverseState`
  (documents, editors keyed by id with selections/options/visible ranges/diff
  info, visible editors, active editor, tab groups/tabs) and enforces
  `DocumentOpened -> EditorAttached -> Active -> PropertiesChanged -> EditorDetached`
  for both vanilla `ExtHost*` names and [Mountain][Mountain] ⛰️ aliases. An
  editor id must be announced before properties reach `ExtHostEditors`; removing
  a document detaches its editors and clears a removed active editor; unknown
  explicit ids raise `Cocoon:Reverse:<Kind>:<method>:<detail>`.
- `Source/Protocol/ReverseDefaults.ts` supplies `VSBuffer`/
  `SerializableObjectWithBuffers` helpers, base64 buffer conversion, the
  `MessageType.Terminate` sender, the process-wide lifecycle state machine
  (`Running -> ShutdownRequested|Reloading -> Deactivating -> Flushed -> Exited`),
  and storage-flush tracking.
- `$shutdown`, `extensionHost.close`, and `extensionHost.reload` send the
  vanilla `MessageType.Terminate` frame so the extension host deactivates every
  extension, flushes storage, and exits; duplicate requests are idempotent.
  [Mountain][Mountain] ⛰️ owns the hard-kill timeout and relaunch after a
  reload. `extensionHostMessage` and its reverse relay remain the only raw-frame
  paths.

### Source/Protocol/Drive.ts and Source/Protocol/InitData.ts

- `DriveCalls` declares the five calls `Drive` makes (`$initializeWorkspace`,
  `$initializeConfiguration`, `$acceptConfigurationChanged`,
  `$startExtensionHost`, `$activateByEvent`); `DeltaCalls` declares
  `$deltaExtensions`. `Drive` seeds the extension snapshot, waits
  `LAND_DRIVE_DELAY_MS` (default `0`; readiness is the `Initialized` handshake),
  initializes the workspace from `InitData.workspace` (`null` when absent) and
  configuration from `ConfigurationData(InitData)`, sends the initial
  `$acceptConfigurationChanged` with empty `keys`/`overrides`, starts the
  extension host with `InitData.extensions`, and activates `LAND_ACTIVATE_EVENT`
  (default `*`) with kind `0`. After activation it applies
  `LAND_EXTENSION_DELTA_FILE` when that file exists.
- `Source/Protocol/InitData.ts` reads, parses, and normalizes
  `LAND_INIT_DATA_FILE` when set and present; otherwise `BuildInitData` resolves
  the [Rest][Rest] ⛱️ product metadata, scans extension manifests
  (`LAND_EXTENSION_DIRS` or the resolved extensions root), creates storage/log
  directories, and returns explicit defaults (`autoStart: false`, `uiKind: 1`,
  `workspace: null`, `remote.isRemote: false`, version/commit/ quality/appName,
  `environment.appLanguage`, `environment.appUriScheme`). `NormalizeInitData`
  forces `autoStart` off so `Drive` owns the single start call; `VerifyCommit`
  rejects a commit mismatch with
  `Cocoon:InitData:VersionMismatch:<init>:<product>`; `VerifyPackaging` requires
  `type: "module"` and, when `main` is set, an out entry.

### Source/Telemetry/OTLPBridge.ts and Source/Telemetry/Configuration.ts

- Configuration reads `Pipe` (default `http://127.0.0.1:4318`), `Emit`,
  `Capture`, and `NODE_ENV`.
- `Emit` is `Emit && Capture && NODE_ENV !== "production"`; only `false`, `0`,
  `off`, and `""` count as false (case-insensitive). `Capture=false` disables
  `Emit`.
- The telemetry overlay sets `Emit=false` and `Capture=false`; code fallbacks
  are `Emit=true` and `Capture=true`. `Trace` is read from the environment
  (empty when unset), and `Record` gates [Mountain][Mountain] ⛰️'s dev-log file
  sink, not an OTLP payload mirror.
- `CaptureSpan()` builds a `resourceSpans` payload and starts a 200 ms HTTP(S)
  request; `WithSpan()` times a body and emits `<Name>` or `<Name>:error`.
- `OTLPAvailable` starts from `Emit`, flips to `false` on the first non-2xx,
  request error, or synchronous throw, and never retries. Spans are not batched
  or flushed on exit. OTLP is the only telemetry pipe.

### Source/Debug/Server.ts

- `Start()` binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`, `0` =
  ephemeral) when `DebugServer` selects `cocoon` or `both`; it is idempotent
  while running. `Ready()` resolves the actual bound port (rejects
  `Debug:Server:NotStarted` / `Debug:Server:Listen:<code>` and clears the
  instance on a listen error); `Stop()` returns a promise that resolves after
  `close()`.
- Routes: `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes`;
  `POST /execute`, `/command`; unknown routes answer `404`.
- `RegisterHooks()` supplies `ListCommands`, `ExecuteCommand`, `ListExtensions`,
  and `Health`; without hooks the lists report `unavailable`. `/health` carries
  `bridge` from `Hooks.Health?.() ?? null` (`MainContext` and `Lifecycle` when
  wired by the composition root) and `build` from
  `Source/Configuration/Variants.ts` `Compiled()`.
- `/execute` evaluates JavaScript in the [Cocoon][Cocoon] 🦋 process with no
  isolation or timeout; it is a development tool. There is no production guard;
  the `DebugServer` value alone decides whether the listener starts.

### Source/Services/Dev/Log.ts and Source/Utility/Land/Fix/Log.ts

- `CocoonDevLog(Tag, Message, Detail?)` writes `[DEV:<TAG>]` to stdout when
  `Trace` enables the tag; `all`/`short` enable all tags, and `Trace` is read
  once at module load.
- `LandFixLog` writes `[LandFix:<Tag>]` lines gated by `Mend` (`off`, `short`
  (default), `long`, or an exact tag allowlist), with `DebugOnce`/`InfoOnce`
  deduplication.

### Build configuration

- `Source/Configuration/` holds `Source/Configuration/Route.ts` (route record
  and policy mirror), `Source/Configuration/Variants.ts`
  (content/hosting/transport variants and selection), and
  `Source/Configuration/BundlePlan.ts` (bundle inputs/defines for one content
  variant). `Source/prepublishOnly.sh` compiles this directory to
  `Configuration/` with `Rest Compile`; `Configuration/BundlePlan.js` is the
  compiled plan entry.
- [Rest][Rest] ⛱️ is the compiler and bundler: `Rest Compile` (OXC) compiles
  `Source/**/*.ts` to `Target/`, and `Rest Bundle` (Rolldown) produces the
  self-contained `Main`, `Child`, `Bridge`, and `Hooks` entries.
- `Source/prepublishOnly.sh` validates `LAND_COCOON_VARIANT`
  (`Main|Child|Bridge|Hooks|All`) and `LAND_COCOON_BUILD` (`Source|Bundle|Both`,
  default `Both`), compiles configuration and source (unminified dev tree with
  source maps when `__DEV__` is true, minified otherwise), bundles the selected
  content variant(s), and removes generated declaration artifacts from
  `Configuration/Generated`.
- `Source/Run.sh` compiles configuration and runs
  `Rest Watch --Input Source --Output Target`; `pnpm Run` maps to
  `sh Source/Run.sh`.
- `Source/Smoke.mjs` builds every content variant, load-checks the outputs, runs
  the R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes against the bundled Main entry
  (`Target/Bootstrap/Implementation/Cocoon/Main.js`), and writes
  `Target/receipts/Build.json`.
- `pnpm run gate` = `pnpm test` (`vitest --run`, 20 files / 170 tests) +
  `pnpm type-check` (`tsc --noEmit -p tsconfig.check.json`) + `pnpm smoke`.
- [Maintain][Maintain] 💪🏻 owns the build/update/format CLI
  (`Maintain Build --Profile <name>` / `--Variant <name>`); [Cocoon][Cocoon] 🦋
  keeps its own `Source/Run.sh`, `Source/prepublishOnly.sh`, and
  `Source/Smoke.mjs` scripts.

---

## Process and Transport Boundaries 🔀

| Boundary                       | Owner                   | Notes                                                                                                                                                   |
| ------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compiled VS Code tree          | [Rest][Rest] ⛱️         | `Target/Microsoft/VSCode/out`, exposed as `@codeeditorland/rest`                                                                                        |
| Extension host process         | [Cocoon][Cocoon] 🦋     | Default `CocoonInProcess`; hosts `extensionHostProcess.js`. `CocoonChild`, `WebWorker`, and `Stdio` are opt-in hosting variants                         |
| Native host and restart policy | [Mountain][Mountain] ⛰️ | [Mountain][Mountain] supervises the [Cocoon][Cocoon] 🦋 process and owns native handlers                                                                |
| RPC to [Mountain][Mountain] ⛰️ | [Vine][Vine] 🌿         | Loopback gRPC, token-authenticated, optional TLS; [Cocoon][Cocoon] 🦋 calls `Vine.CocoonService/ProcessMountainRequest` and serves `Vine.CocoonService` |
| Rust/WASM extension host       | [Grove][Grove] 🌳       | Separate host, `Provides: ["extension-host"]`, Wasmtime sandbox; not a store                                                                            |
| Build/update/format CLI        | [Maintain][Maintain] 💪🏻 | Owns the CLI (`Maintain Build --Profile` / `--Variant`); [Cocoon][Cocoon] 🦋 keeps `Source/Run.sh`, `Source/prepublishOnly.sh`, `Source/Smoke.mjs`      |

| Hosting                     | Selected by                            | Behaviour                                                                                     |
| --------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `CocoonInProcess` (default) | `CocoonNode`, `R9`, `R32`, `InProcess` | `Source/Bootstrap/Implementation/Cocoon/Main.ts` imports `extensionHostProcess.js` in-process |
| `CocoonChild`               | `LAND_EXTHOST_CHILD=1`                 | `RunChild` imports the extension host in a child entry                                        |
| `WebWorker`                 | `ExtensionHost=WebWorker`              | `RunWorker` hosts the Node entry in `worker_threads` over MessagePort                         |
| `ServerChild`               | `ExtensionHost=ServerNode`             | External; the vanilla server owns the extension host                                          |
| `None`                      | `ExtensionHost=None`                   | No extension host on the route                                                                |
| `WASM`                      | `ExtensionHost=GroveWASM`              | Unsupported; throws `Cocoon:Hosting:WASM:Unsupported`                                         |

| Transport         | Selected by                                           | Behaviour                                                        |
| ----------------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| `Pipe` (default)  | `TauriIPC`/`TauriEvents`, or `LAND_EXTHOST_TRANSPORT` | Listen on `LAND_EXTHOST_SOCKET` or `PipePath()`                  |
| `Bridge`          | Bridge route/transport                                | Listen on loopback                                               |
| `InheritedSocket` | `ServerWS`                                            | Wrap `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected socket |
| `MessagePort`     | WebWorker hosting                                     | `worker_threads` MessageChannel                                  |
| `Stdio`           | `WsDirect`/`WebSocketDirect`, or explicit transport   | 4-byte big-endian length-prefixed frames over child stdin/stdout |

---

## Telemetry and Diagnostics 📡

```mermaid
flowchart LR
    Span["CaptureSpan / WithSpan"] --> Gate{"Emit && Capture && NODE_ENV != production"}
    Gate -->|"no"| Drop["return"]
    Gate -->|"yes"| Post["POST <Pipe>/v1/traces"]
    Post -->|"non-2xx or error"| Off["OTLPAvailable = false"]
    Post -->|"2xx"| Done["done"]
```

`Source/Hooks/Telemetry.ts` gates `Span`/`LogEvent` on
`HooksEnabled("Telemetry")` and the `Emit` gate; `LogEvent` maps vanilla
`MainThreadTelemetryShape` `$publicLog`/`$publicLog2` calls to a
`maincontext.<Method>` span. `Source/Debug/Server.ts` provides the loopback
inspection server and `/health` exposes `bridge.MainContext`,
`bridge.Lifecycle`, and `build` when wired.

---

## Related Documentation 📖

- [README](./README.md)
- [Architecture](./Architecture.md)
- [VS Code Validation Checklist](./VsCodeValidationChecklist.md)
- [Cocoon Implementation Summary](./CocoonImplementationSummary.md)

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)

---

## Reference Links 🔗

[Air]: https://github.com/CodeEditorLand/Air
[Cache]: https://github.com/CodeEditorLand/Cache
[Cocoon]: https://github.com/CodeEditorLand/Cocoon
[Common]: https://github.com/CodeEditorLand/Common
[Echo]: https://github.com/CodeEditorLand/Echo
[Editor]: https://github.com/DependencyCodeEditorLand/Editor
[Exchange]: https://github.com/CodeEditorLand/Exchange
[Grove]: https://github.com/CodeEditorLand/Grove
[Land]: https://github.com/CodeEditorLand/Land
[Maintain]: https://github.com/CodeEditorLand/Maintain
[Mist]: https://github.com/CodeEditorLand/Mist
[Mountain]: https://github.com/CodeEditorLand/Mountain
[Rest]: https://github.com/CodeEditorLand/Rest
[SideCar]: https://github.com/CodeEditorLand/SideCar
[Sky]: https://github.com/CodeEditorLand/Sky
[Vine]: https://github.com/CodeEditorLand/Vine
[Water]: https://github.com/CodeEditorLand/Water
[Wind]: https://github.com/CodeEditorLand/Wind
[Worker]: https://github.com/CodeEditorLand/Worker
