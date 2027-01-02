<table>
	<tr>
		<td>
			<a href="https://github.com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Update" title="Update" />
				</picture>
			</a>
			<br />
			<a href="https://github.com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Issue" title="Issue" />
				</picture>
			</a>
		</td>
		<td>
			<a href="https://github.com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Star" title="Star" />
				</picture>
			</a>
			<br />
			<a href="https://github.com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Download" title="Download" />
				</picture>
			</a>
		</td>
	</tr>
</table>

# [**Cocoon**][Cocoon] 🦋

The `Node.js` Vanilla Extension Host for Land 🏞️

> **[`Mountain`][Mountain] ⛰️ needs to run `VS Code`'s real extension host, but
> the host expects `VS Code`'s own IPC bootstrap, initialization data and
> main-thread RPC handlers. Without that plumbing it cannot start on its own.**

_"Import the real extension host in-process, speak its `RPCProtocol` handshake,
and let the workbench do the rest."_

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE)
[![Node.js Version](https://img.shields.io/badge/Node.js-24.22.3+-blue.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-blue.svg)](https://www.typescriptlang.org/)
[![Rolldown](https://img.shields.io/badge/Rolldown-1.5.1-yellow.svg)](https://rolldown.rs/)

**[@codeeditorland/cocoon](https://www.npmjs.com/package/@codeeditorland/cocoon)** 📦

---

## Table of Contents 📑

1. [Overview](#overview)
2. [Plane and ownership](#plane-and-ownership)
3. [Key Features](#key-features)
4. [Core Architecture Principles](#core-architecture-principles)
5. [System Architecture](#system-architecture)
6. [Key Components](#key-components)
7. [Project Structure](#project-structure)
8. [In the Land Project](#in-the-land-project)
9. [Getting Started](#getting-started)
10. [Security](#security)
11. [Compatibility](#compatibility)
12. [API Reference](#api-reference)
13. [Related Documentation](#related-documentation)
14. [License](#license)
15. [Changelog](#changelog)
16. [Funding & Acknowledgements](#funding--acknowledgements)

---

## Overview 📋

[**Cocoon**][Cocoon] 🦋 is the `Node.js` extension host for the
[**Land**][Land] 🏞️ Code Editor. It does not reimplement the `VS Code` extension
API. Instead, it hosts the vanilla extension host compiled by
[**Rest**][Rest] ⛱️ (`out/vs/workbench/api/node/extensionHostProcess.js`) in the
same process and speaks the vanilla `RPCProtocol` / `MainContext` protocol with
it. The entry sets `_VSCODE_FILE_ROOT` and imports the compiled extension host
directly.

[`Cocoon`][Cocoon] 🦋 is the `JavaScript` and `TypeScript` extension host.
[**Grove**][Grove] 🌳 is the `Rust`/`WebAssembly` extension host for native
extensions.

Existing `VS Code` extensions load from their normal folders and manifests. They
call the standard `vscode` API and receive the same activation events, workspace
data, configuration and commands they expect in `VS Code`.

Language servers, formatters, linters and other extensions activate through the
normal extension model. They work with the editor's documents, diagnostics and
commands without a Land-specific adapter.

Extensions that contribute debuggers, color themes, icon themes, snippets and
keybindings are discovered through their manifests. The workbench renders their
contributions the same way it does in `VS Code`.

[`Cocoon`][Cocoon] 🦋 resolves the [`Rest`][Rest] ⛱️ output (`LAND_VSCODE_OUT`,
`@codeeditorland/rest/Target/Microsoft/VSCode/out`, or sibling `Rest/` /
`Static/Application` paths), builds initialization data from `product.json` and
installed extension manifests (or normalizes the payload
[`Mountain`][Mountain] ⛰️ supplies through `LAND_INIT_DATA_FILE`), opens a
loopback Unix socket (or `Windows` named pipe), sets `VSCODE_EXTHOST_IPC_HOOK`
and `VSCODE_PARENT_PID`, and drives the handshake: `Ready` → `InitData` →
`Initialized` → `RPCProtocol`. Then it runs `$initializeWorkspace`,
`$initializeConfiguration`, `$startExtensionHost` and `$activateByEvent`. The
default `CocoonInProcess` route hosts the extension host in the
[`Cocoon`][Cocoon] 🦋 process; `CocoonChild` (`LAND_EXTHOST_CHILD=1`),
`WebWorker` and `Stdio` hosting variants remain available for explicit
selection.

[`Cocoon`][Cocoon] 🦋 also serves the inbound `Vine.CocoonService` gRPC
endpoints on loopback (`COCOON_GRPC_PORT`, default `50052`) so
[`Mountain`][Mountain] ⛰️ can send reverse `cocoon:notify` / `cocoon:request`
calls into the hosted extension host, and forwards `MainContext` `Relay` calls
to [`Mountain`][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest`.

**[`Cocoon`][Cocoon] 🦋 is engineered to:**

1. **Host the Real Extension Host** - Import [`Rest`][Rest] ⛱️'s compiled
   `extensionHostProcess.js` in-process on the default route instead of
   reimplementing the API surface.
2. **Speak the Vanilla Protocol** - Load `PersistentProtocol`, `NodeSocket`,
   `RPCProtocol`, `MainContext` and `ExtHostContext` from the [`Rest`][Rest] ⛱️
   output and complete the stock handshake.
3. **Synthesize Initialization Data** - Scan `product.json` and extension
   directories (`LAND_EXTENSION_DIRS`) to build the `InitData` the host expects,
   or normalize the payload [`Mountain`][Mountain] ⛰️ supplies through
   `LAND_INIT_DATA_FILE`.
4. **Expose Runtime Introspection** - Optional loopback `DebugServer` (`:9934`)
   and tagged/dev logging for diagnosing the sidecar.
5. **Keep Telemetry and Builds Lean** - `OTLP` telemetry is dev-only and opt-in,
   with a `Rest Compile` (OXC) + `Rest Bundle` (Rolldown) pipeline and a
   self-contained bootstrap bundle.

---

## Plane and ownership 🧭

- **Plane: Product** (host of the vanilla `VS Code` extension host;
  Rest-compiled).
- **Owner:** [`Cocoon`][Cocoon] 🦋; protocol bridge boundaries under
  `Source/Protocol/`.
- **May read:** the Maintain Codegen
  `Source/Protocol/Generated/MainThreadProtocol.ts` and `ReverseProtocol.ts`
  generated tables, the derived `MainContext` inventory, and receipts.
- **May write:** `Source/**`, `Test/**`, authored `Configuration/**` build
  config.
- **Never:** research `Keys`/driver artifacts, `Research/**`, [Water][Water] 💧
  crate dependencies, local classification ledgers.
- **Gates:** `pnpm test`, `pnpm run type-check` and `pnpm run smoke`; standards
  `Cocoon-Bridge` and `Cocoon-Tile-Convention`.

---

## Key Features 🦋

- **Single-Process Host.**

    `Source/Bootstrap/Implementation/Cocoon/Main.ts` is the composition root
    over
    `Source/Protocol/{Rest,InitData,Socket,Handshake,MainContext,Drive,Reverse,Server}.ts`
    and `Source/Bootstrap/Implementation/Cocoon/Port.ts`. It resolves the
    [`Rest`][Rest] ⛱️ output, builds `InitData`, opens a private socket (or
    wraps an inherited socket), runs the `Ready` → `InitData` → `Initialized` →
    `RPCProtocol` handshake, sets `VSCODE_EXTHOST_IPC_HOOK` and imports
    `vs/workbench/api/node/extensionHostProcess.js` in the same process. The
    default `CocoonInProcess` route is the single-process path; `CocoonChild`,
    `WebWorker` and `Stdio` remain selectable hosting variants. The handshake
    has a 30 s default timeout (`DefaultHandshakeTimeoutMs` = `30000`) with
    transport error handling; a stalled handshake calls its timeout callback and
    leaves rejection/transport cleanup to the caller. `InstallExitGate()` waits
    up to 1500 ms for tracked storage RPCs before the vanilla terminate path
    exits.

- **Stock Protocol.**

    The parent loads `PersistentProtocol`, `NodeSocket`, `VSBuffer`,
    `RPCProtocol`, `MainContext` and `ExtHostContext` from the [`Rest`][Rest] ⛱️
    output. `RegisterMainHandlers` in
    `Source/Bootstrap/Implementation/Cocoon/Main.ts` wires
    `Source/Bridge/MainContext.ts` `RegisterBridge` to
    `Source/Protocol/MainContext.ts` `RegisterMainContext`, which registers a
    proxy for every `MainContext` identifier and resolves every method through
    `Classify`.

- **Native Bootstrap Replies.**

    Six methods are classified as native overrides on top of the generated
    table: `$getInitialState`, `$getTools`, `$getCommands`, `$getExtension`,
    `$asBrowserUri` and `$logExtensionHostMessage`. `$getInitialState`,
    `$getCommands` and `$getTools` forward through the active Relay hook to
    [`Mountain`][Mountain] ⛰️'s `getInitialState`/`getCommands`/`getTools`
    routes so the ext host sees the real window state and command and
    language-model tool registries. `$getInitialState` falls back to
    `{ isActive: true, isFocused: true }` and `$getTools`/`$getCommands` answer
    `[]` only when no Relay hook is registered or [`Mountain`][Mountain] ⛰️
    reports the route unmapped; `$getTools` records are normalized to the
    ext-host `id`/`modelDescription` DTO shape. `$getExtension` answers from the
    extension snapshot seeded by `Drive` (or `null`), `$asBrowserUri` echoes its
    argument and `$logExtensionHostMessage` prints `[exthost:console]` locally.

- **Method Classification and Ledger.**

    Every other method uses the derived
    `Source/Protocol/MainContext/Inventory.ts` inventory projected from the sole
    generated `Source/Protocol/Generated/MainThreadProtocol.ts`
    `MainThreadMethodRows` (declared and heritage-inherited protocol methods)
    and `MainThreadShapeRows` (every `MainThread*` shape including method-less
    shapes). Every declared method is `Relay` by default; `Upstream` is
    reserved. Evidence is `Rest:extHost.protocol:<key>` (upstream protocol facts
    are the sole evidence owner; no probe-observed keys are emitted). The
    inventory derives `RELAY_COUNT`/`UPSTREAM_COUNT` and the native-override
    classification counts from the generated rows. `DIGEST` is the generated
    `MainThreadProtocolDigest` over the canonical method rows; the generated
    `MainThreadProtocol.ts` carries the shape metadata rows and digest, and
    `Configuration/Generated` carries no generated table. An undeclared method
    gets an explicit `Discard` with a
    `Cocoon:MainContext:Unknown:<surface>/$<method>` reason. Calls and per-kind
    counts are recorded in the `Ledger`.

- **Route-Aware Relay.**

    `Relay` calls forward through `Source/Protocol/Relay.ts` `CreateRelay()`
    (wired in `Source/Bootstrap/Implementation/Cocoon/Main.ts` via
    `Source/Bridge/MainContext.ts`). They use a route-aware HTTP/2 gRPC call to
    [`Mountain`][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest` with
    the `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN`. The address comes
    from `LAND_MOUNTAIN_GRPC`, or `MOUNTAIN_GRPC_HOST` (default `127.0.0.1`) +
    `MOUNTAIN_GRPC_PORT` (default `50051`). The route record
    (`LandRoute`/`LandProfile`/`LandShell`/
    `LandWorkbench`/`LandExtensionHost`/`LandTransport`/`LandCompile`) selects
    the policy table in `Source/Configuration/Route.ts` (`RouteFromEnv`,
    `RoutePolicies`, `PolicyOf`, `AllowsPeer`, `TLSEnabled`). `Disabled` rejects
    `Relay:Policy:Disabled:<route>`. `Loopback` and `Bridge` refuse non-loopback
    before a socket and require the token. `Remote` allows non-loopback but
    requires `MOUNTAIN_ENABLE_TLS` and a readable `MOUNTAIN_TLS_CA`
    (`rejectUnauthorized: true`). A [`Mountain`][Mountain] ⛰️ `RPCError` frame,
    non-zero `grpc-status`, connect error or timeout rejects with an explicit
    `Relay:<kind>:<detail>` error and records
    `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` in the
    ledger, except [`Mountain`][Mountain] ⛰️'s
    `-32601`/`Unimplemented`/`Method ... not found` for an unmapped method,
    which records
    `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
    resolves `undefined`. The default timeout is 5 s; `$showMessage` waits up to
    300 s. `RelayMethod` maps dialogs to `UserInterface.Show*`, document/search
    methods to their [`Mountain`][Mountain] ⛰️ route names and SCM/QuickDiff
    methods to `$scm:<method>`. The generated
    `Source/Protocol/Generated/MainThreadProtocol.ts` table maps shape-aware
    `<Shape>/$<method>` names, including
    `MainThreadTreeViewsShape/$resolveDropFileData` ->
    `$tree:resolveDropFileData`; its `MainThreadMethodTable`,
    `MainThreadLegacyWireRows`, `MainThreadSCMSurfaces` and
    `MainThreadAmbiguousNames` declarations are the single wire/fallback
    authority read by [`Maintain`][Maintain] 💪🏻's `Derive::Relay::Record::Table`
    reader. `RelayParameters` reads the generated `MainThreadPayloadByMethod`
    mappings to normalize positional ext-host arguments into
    [`Mountain`][Mountain] ⛰️'s object payloads (for example `$readFile` into
    `{ path, uri, options }`, `$writeFile` into
    `{ content, options, path, uri }`, and `$showMessage` into
    `{ severity, message, options, commands }`). `showTextDocument` replies map
    to the ext-host `land-editor-<n>` id (null/`{ success: false }`/error
    replies resolve `undefined`), and `$showTextDocument`/`$tryShowTextDocument`
    options are normalized (`position` -> 1-based `viewColumn`, `selection`,
    `pinned`, `preserveFocus`). `Test/Relay.test.ts` and
    `Test/RelayIntegration.test.ts` prove the wire codec, headers, error mapping
    and local HTTP/2 integration.

- **Reverse Bridge and [`Vine`][Vine] 🌿 Server.**

    `Source/Protocol/Reverse.ts` dispatches `cocoon:notify` / `cocoon:request`
    calls from Mountain/Sky onto the hosted ext-host `ExtHostContext` proxies.
    `Source/Protocol/Server.ts` serves the inbound `Vine.CocoonService` HTTP/2
    endpoints on `127.0.0.1:${COCOON_GRPC_PORT || 50052}`:
    `ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation` and
    `OpenChannelFromMountain`; it checks `x-vine-auth-token` against
    `VINE_AUTH_TOKEN` with a constant-time compare (skipped when the token is
    unset) and answers `grpc-status 16` (UNAUTHENTICATED) on a mismatch. The
    reverse route table is generated from the authored
    `Source/Protocol/Generated/ReversePolicy.ts`, the [`Rest`][Rest] ⛱️ protocol
    facts and the Mountain/Vine sender scan by `Maintain Codegen Reverse` into
    `Source/Protocol/Generated/ReverseRoutes.ts` (one row per derived key and
    kind; the row, kind and distinct-key counts are the module's generated
    exports), with one transparent marshalling contract row per derived row in
    `Source/Protocol/Generated/ReverseAdapters.ts`. The runtime registry binds
    every generated row to its hand route, else its generated adapter, else a
    typed disabled route, and records hand routes without a generated row; the
    coverage gate requires both lists empty. The dispatcher covers webview
    messages/view state/disposal/resolution, `progress.cancel`, configuration
    and workspace acceptance/deltas, activation and extension deltas, tree
    interaction, SCM callbacks/history, debug
    configuration/sessions/breakpoints, decorations, URI handling, tests, quick
    input, the `$provide*`/`$prepare*`/resolve/release/inline language-feature
    families, document/model metadata, file operations, terminal and extension
    pseudoterminal routes, tasks, authentication, workspace trust, MCP state,
    status bar and commands, search, tunnels, custom editors, and the
    editor/selection/active-editor/tab flow owned by
    `Source/Protocol/EditorFlow.ts`. `Source/Protocol/ReverseDefaults.ts`
    supplies buffer conversion (`SerializableObjectWithBuffers`, base64
    payloads), the `MessageType.Terminate` sender, the lifecycle state machine
    (`Running -> ShutdownRequested|Reloading -> Deactivating -> Flushed -> Exited`,
    with `Reattached` for a new session after exit) and storage-flush tracking.
    `$shutdown`, `extensionHost.close` and `extensionHost.reload` send the
    vanilla `MessageType.Terminate` frame so the extension host deactivates
    extensions and flushes storage; [`Mountain`][Mountain] ⛰️ owns the hard-kill
    timeout and relaunch. Unmapped methods answer
    `Cocoon:Reverse:UnmappedRequest/Notification:<method>`; known-method
    failures wrap as `Cocoon:Reverse:Failed:<method>:<detail>`. Before the
    handshake, handlers answer
    `Cocoon:Server:UnmappedRequest/Notification:<method>`.
    `Test/Reverse.test.ts`, `Test/Protocol/ReverseRoutes.test.ts` and
    `Test/Protocol/ReverseAudit.test.ts` prove route mappings, policy coverage
    and audit limits; `ReverseAudit` narrows the remaining workbench-only
    families per method (15 files / 71 methods in `WorkbenchOnlyFileMethods`).

- **Editor Flow.**

    `Source/Protocol/EditorFlow.ts` keeps one `EditorFlowState` per reverse
    dispatcher (documents, editors keyed by id with selections/options/visible
    ranges/diff info, visible editors, active editor, tab groups/tabs) and
    enforces
    `DocumentOpened -> EditorAttached -> Active -> PropertiesChanged -> EditorDetached`
    for both vanilla `ExtHost*` names and [`Mountain`][Mountain] ⛰️ aliases. An
    editor id must be announced before properties reach `ExtHostEditors`;
    removing a document detaches its editors and clears a removed active editor;
    unknown explicit ids raise `Cocoon:Reverse:<Kind>:<method>:<detail>`.

- **Drive and Extension Deltas.**

    `Drive` calls `$initializeWorkspace`, `$initializeConfiguration`,
    `$acceptConfigurationChanged` (initial configuration data + empty change,
    and runtime updates through `ApplyConfigurationChange`),
    `$startExtensionHost` and `$activateByEvent` using `LAND_ACTIVATE_EVENT`
    (default `*`; optional settle delay `LAND_DRIVE_DELAY_MS`, default `0`
    because the `Initialized` handshake is the readiness gate). `ExtensionDelta`
    / `ApplyExtensionDelta` compute and send the vanilla
    `IExtensionDescriptionDelta` through `$deltaExtensions`. `InitData`
    propagates `landConfiguration` (the normalized configuration data:
    `defaults`, `policy`, `application`, `userLocal`, `userRemote`, `workspace`,
    `folders` and `configurationScopes`) along with workspace folders and
    extension deltas when [`Mountain`][Mountain] ⛰️ supplies it;
    `NormalizeInitData` normalizes every configuration scope and leaves an
    absent `landConfiguration` absent. `LAND_EXTENSION_DELTA_FILE` applies a
    JSON next snapshot after activation. `ConfigurationInspect(Key, Data?)`
    returns the vanilla inspect shape
    (`value`/`defaultValue`/`userValue`/`workspaceValue`/`workspaceFolderValue`/
    `memoryValue`). `VerifyCommit(InitData, Out)` refuses a commit mismatch
    (`Cocoon:InitData:VersionMismatch:<init>:<product>`) before hosting.
    `VerifyPackaging(Out)` requires the [`Rest`][Rest] ⛱️ tree `package.json` to
    be `type: "module"` with `main` under `out/`
    (`Cocoon:Packaging:Esm:`/`:Main:`).

- **Telemetry Observer.**

    `Source/Bootstrap/Implementation/Cocoon/Main.ts` passes
    `Source/Hooks/Telemetry.ts` `LogEvent` as the telemetry hook to
    `RegisterMainContext`; it maps `$publicLog`/`$publicLog2` to
    `maincontext.<Method>` spans without changing their generated
    classification.

- **Shared Lifecycle.**

    `Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts` carries `ExitCodeName`
    (55 `VersionMismatch`, 81 `UnexpectedError`, >128 `Signal`),
    `TerminationBudgetMs` (5000 ms), `ReconnectionGraceMs` (reads
    `VSCODE_RECONNECTION_GRACE_TIME`, default 0), `WatchParent` and
    `TerminateChild`. The `Ready` → `InitData` → `Initialized` → RPC switch is
    shared through `Port.RunPort` (socket path, Worker MessagePort and Stdio
    child); closing the port clears the process-wide Relay capture through
    `ResetRelayState` so provider registrations, queued events and pending
    quick-input promises do not leak into the next session.
    `Source/Bootstrap/Implementation/Cocoon/Main.ts` is a composition root with
    no handshake logic of its own.

- **Initialization Data Synthesis.**

    `Source/Protocol/InitData.ts` `BuildInitData` reads and normalizes
    `LAND_INIT_DATA_FILE` when the file exists (the Mountain-supplied payload).
    Otherwise it reads `product.json`, scans extension roots from
    `LAND_EXTENSION_DIRS` (or the [`Rest`][Rest] ⛱️ `extensions/` directory),
    creates storage and log directories (`LAND_STORAGE_HOME`, `LAND_LOGS_DIR`),
    seeds telemetry identifiers and falls back to `ProductVersion` or `1.118.0`.
    `ResolveLanguage` mirrors [`Mountain`][Mountain] ⛰️'s `EnvironmentProvider`
    precedence (`VSCODE_NLS_CONFIG` → `VSLANG` → `LC_ALL` → `LANG`, default
    `en`) and `ResolveURIScheme` prefers the runtime `ProductURLProtocol` over
    `product.json`; both fill `environment.appLanguage`/`appUriScheme` and the
    init-data lifecycle advances `InitDataBuilt` → `LanguageResolved` →
    `URISchemeResolved` → `Delivered`.

- **Process Lifecycle.**

    `SIGINT`, `SIGTERM` and timed exit run the composition root's cleanup, which
    calls the listener's `Cleanup` in `Source/Protocol/Socket.ts` (destroy
    sockets, close the listener, remove the socket file) and stops the
    [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server on the listener path.
    `LAND_SHIM_EXIT_AFTER_MS` adds a timed smoke-test exit. Because the default
    host runs in-process, an extension-host crash exits [`Cocoon`][Cocoon] 🦋
    and [`Mountain`][Mountain] ⛰️'s health monitor owns restart.

- **Loopback Debug Server.**

    `Source/Debug/Server.ts` starts only when `DebugServer=cocoon` or `both`
    (default port `9934`, `DebugServerPortCocoon`; `0` = ephemeral).
    `Source/Bootstrap/Implementation/Cocoon/Main.ts` wires it at startup so
    `/health` carries `bridge.MainContext` (the `MainContext` ledger snapshot:
    `Native`, `Relay`, `Upstream`, `Discard`, `Generated` summary, per-surface
    counts and recorded non-native reasons), `bridge.Lifecycle` and `build`. It
    exposes `/health`, `/layers`, `/execute`, `/extensions`, `/commands`,
    `/command` and `/processes` over `127.0.0.1` only. `RegisterHooks`
    late-binds extension, command and health hooks.

- **Dev-Only Telemetry.**

    `OTLP` is the only telemetry pipe and is dev-only and opt-in.
    `Source/Telemetry/Configuration.ts` reads `Pipe` (default
    `http://127.0.0.1:4318`), `Emit`, `Capture` and `NODE_ENV`; `Emit` is true
    only when `Emit` and `Capture` are true and `NODE_ENV !== "production"`
    (`Capture=false` is the master kill switch).
    `Source/Telemetry/OTLPBridge.ts` POSTs one `resourceSpans` payload to
    `<Pipe>/v1/traces` with a 200 ms timeout, swallows failures, disables export
    for the process on the first failure and never retries. `WithSpan` emits
    `<Name>` on success and `<Name>:error` on throw. Spans are not batched or
    flushed on exit. The telemetry overlay sets `Emit=false` and
    `Capture=false`; code fallbacks are `Emit=true` and `Capture=true`, and
    content bundles define `process.env.NODE_ENV` from the build environment
    (default `production` for non-dev builds). `Trace` is read from the
    environment (empty when unset) and `Record` gates
    [`Mountain`][Mountain] ⛰️'s dev-log file sink, not an OTLP payload mirror.

- **Structured Logging.**

    `CocoonDevLog` filters `[DEV:<TAG>]` lines through the `Trace` environment
    variable (`all`, `short`, or a comma-separated tag list; read once at module
    load). `LandFixLog` writes `[LandFix:<Tag>]` lines controlled by `Mend`
    (`off`, `short` default, `long`, or a tag allowlist) with `DebugOnce`/
    `InfoOnce` deduplication and survives the minified production bundle.

- **Build Variants.**

    `Source/Configuration/Route.ts` owns the route record and Vine/Mountain
    policy mirror (`RouteFromEnv`, `RoutePolicies`, `PolicyOf`, `AllowsPeer`,
    `TLSEnabled`). It mirrors 87 route rows (52 numbered/variant + 35 named),
    **47 build profiles** (including `oxc-bundle`) and 17 `.env.Land.*`
    overlays onto the **25 canonical
    [`Mountain`][Mountain] ⛰️ presets** (23 named + 2 extra Legacy/Offline)
    (`ProfilePresets`, `Overlays`, `MountainPresets`), generated from
    `Common::Domain::Route::{Profiles,Overlays,Routes}` + `RouteShell::Table`.
    `Source/Configuration/Variants.ts` derives the [`Cocoon`][Cocoon] 🦋 build
    configurations from the shared `BundleTarget`: `Main` (full sidecar
    composition root), `Child` (`LAND_EXTHOST_CHILD=1`,
    `Source/Bootstrap/Implementation/Cocoon/Child.ts`: `_VSCODE_FILE_ROOT` +
    `extensionHostProcess.js`), `Bridge` (`Source/Bridge/MainContext.ts`:
    generated `MainContext` handlers forwarding `Relay` calls to
    [`Mountain`][Mountain] ⛰️), `Hooks`
    (`Source/Hooks/{Telemetry,Debug,DevLog}.ts`, gated by `LAND_COCOON_HOOKS`),
    `Bundle` (`Rest Bundle` / Rolldown production single-file) and `Source`
    (unminified dev files). It also derives `HostingVariants` (`ServerChild`,
    `CocoonChild`, `CocoonInProcess`, `WebWorker`, `WASM`, `None`) and
    `TransportVariants` (`Pipe`, `InheritedSocket`, `MessagePort`, `Bridge`,
    `Stdio`) from the generated FeatureCore profile rows (`ProfileKind`/
    `ProfileFeatures`), the shared `TransportVariants` derivation and
    `BridgePolicy`. Runtime selection is explicit through
    `Source/Bootstrap/Implementation/Cocoon/Hosting.ts` `HostingPlan()` and
    `Source/Protocol/Socket.ts` `TransportPlan()`/`SocketSource()`.
    `CocoonInProcess` runs in-process. `CocoonChild` delegates to `RunChild` (or
    `RunStdio` for `Stdio`). `WebWorker` runs
    `Source/Bootstrap/Implementation/Cocoon/Worker.ts` `RunWorker` (a
    `worker_threads` Worker hosting the upstream extension host over
    MessagePort; `ResolveWorkerEntry` selects the browser DOM original
    `vs/workbench/api/worker/extensionHostWorker.js` when the Rest output
    carries it and otherwise the Node `extensionHostProcess.js` entry; requires
    the `MessagePort` transport, else
    `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`). The browser DOM
    original runs unchanged behind the thin `BrowserWorkerEntry` DOM-worker shim
    (`RunBrowserWorker`): it supplies the `DedicatedWorkerGlobalScope` surface,
    sends the upstream `vscode.init` message, wraps the posted-back
    `MessagePort` as a `MessagePortLike` and runs the same `RunPort` handshake;
    `IndexedDB`/`caches` are not provided under `worker_threads`.
    `RunWorker`/`RunBrowserWorker` call the optional `AttachExtensionHostSink`
    hook so `Main.ts` registers the worker port as the `Protocol/Server`
    ext-host sink and starts the Vine gRPC server beside the worker host: raw
    ext-host frames relay to the stock renderer and renderer
    `extensionHostMessage` frames reach the worker port, exactly as on the
    socket path (`Cocoon:Hosting:WebWorker` no longer refuses stock-owned
    `AwaitRenderer` rows with `NoRendererSink`). `ServerChild` reports External
    (vanilla server owns the extension host) and returns. `None` logs and
    returns. `WASM` throws `Cocoon:Hosting:WASM:Unsupported`. `Pipe`/`Bridge`
    listen on `LAND_EXTHOST_SOCKET`/`PipePath()`. `InheritedSocket` wraps
    `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected `net.Socket` with no
    listener (missing/invalid fd refuses explicitly). `MessagePort` runs over
    the worker `MessageChannel`
    (`Source/Bootstrap/Implementation/Cocoon/Port.ts` `RunPort`: Ready →
    InitData → Initialized → `RPCProtocol`; `SocketSource` refuses non-socket
    plans with `Cocoon:Transport:<Name>:NotSocket`; `InProcess`
    - `MessagePort` refuses `IncompatibleHosting`). `Stdio` runs
      `Source/Bootstrap/Implementation/Cocoon/Stdio.ts` `RunStdio` (child
      process with 4-byte big-endian length-prefixed stdin/stdout frames and a
      `process.parentPort` MessagePort shim, logs to stderr). Unsupported rows
      stay as `Supported: false` mappings with a reason (`WASM` only among
      hosting/transport rows). `SelectVariant` resolves
      `LAND_COCOON_VARIANT`/`LAND_EXTHOST_CHILD`/route
      policy/`NODE_ENV`/`Bundle`. `Configuration/BundlePlan.js` selects the
      entry/outbase/outdir through `BundleTarget(process.env)` and writes the
      define and target files with the
      `__LAND_COCOON_VARIANT__`/`__LAND_COCOON_BUILD__`/`__LAND_COCOON_HOSTING__`/
      `__LAND_COCOON_TRANSPORT__` defines plus the tier defines from
      `CocoonTierDefine`.

- **Build Pipeline.**

    `Source/Run.sh` (`pnpm Run`) compiles `Source/Configuration` to
    `Configuration/` and runs `Rest Watch --Input Source --Output Target` for
    development. `Source/prepublishOnly.sh` selects `LAND_COCOON_VARIANT`
    (`Main` default, `Child`, `Bridge`, `Hooks`, `All`) and `LAND_COCOON_BUILD`
    (`Source`, `Bundle`, `Both` default). It builds each bundle into its own
    outdir (so `All` keeps every output) and refuses hosting/transport names
    passed as content variants (exit 1). It compiles `Source/Configuration` with
    `Rest Compile` (OXC), compiles the source tree with `Rest Compile` (OXC),
    and produces the self-contained
    `Target/Bootstrap/Implementation/Cocoon/Main.js` bundle through
    `Rest Bundle` (Rolldown). `Configuration/BundlePlan.js` reads
    `BundleTarget`, `ResolveDefines` from `@codeeditorland/wind`,
    `CocoonTierDefine` and the [`Cocoon`][Cocoon] 🦋
    build/hosting/transport/variant environment to write the bundle's define and
    target files. The build removes generated declaration artifacts from
    `Configuration/Generated` (`clean_generated_declarations`) so the tree stays
    empty; the generated protocol table lives under
    `Source/Protocol/Generated/MainThreadProtocol.ts`. `Source/Smoke.mjs` builds
    every content variant, `node --check`s and loads each output, runs the route
    smokes against bundled `Main.js`, and writes `Target/receipts/Build.json`.
    Variant campaign routes: R33 Node headless, R3 sidecar, R5 IPC, R30
    embedded, R31 minimal, R10 worker. The route smokes use the fixture
    [`Rest`][Rest] ⛱️ tree `Test/Fixtures/Rest` and assert the
    `$activateByEvent` activation marker, `vanilla extension host started`, and
    sidecar parity markers: `$acceptConfigurationChanged`,
    `$startExtensionHost`, `$activateByEvent`, `$deltaExtensions` (with
    `LAND_EXTENSION_DELTA_FILE`) and InitData `commit=dev` / `version=1.118.0` /
    numeric `parentPid`.

- **Test Gates.**

    The suite covers protocol handlers, initialization data, handshake, sockets,
    relay, reverse dispatch, route parity, variants, boundaries, MainContext
    receipts, tiles and runtime. `Test/MainContext.test.ts`,
    `Test/InitData.test.ts`, `Test/Handshake.test.ts`, `Test/Socket.test.ts`,
    `Test/Relay.test.ts`, `Test/RelayIntegration.test.ts`,
    `Test/Reverse.test.ts`, `Test/ReverseDefaults.test.ts`,
    `Test/Protocol/ReverseRoutes.test.ts`, `Test/Protocol/ReverseAudit.test.ts`,
    `Test/RouteParity.test.ts`, `Test/Latency.test.ts`, `Test/Variants.test.ts`,
    `Test/Boundary.test.ts`, `Test/MainContextReceipt.test.ts`,
    `Test/Tiles.test.ts`, `Test/Markers.test.ts`, `Test/DropFileData.test.ts`
    and `Test/Runtime.test.ts` are the gates. They check the derived
    `MainContext` inventory (identifiers, `$` methods, `MAIN_CONTEXT_ROWS`,
    `MAIN_CONTEXT_METHODS`, `RELAY_COUNT`, `UPSTREAM_COUNT`, and derived
    classification counts) against the Maintain Codegen `MainThreadProtocol.ts`
    tables and digest, the 12 [`Cocoon`][Cocoon] 🦋 tile rows (5 `DriveCalls` +
    1 `DeltaCalls` + 6 `Native` bootstrap replies), the 12 `InitDataDefaults`,
    and the deterministic receipt output (`Target/receipts/MainContext.json`
    computed from the generated tables). The gates read the Maintain-owned
    generated tables and no Water ledger; no silent skip. Standards
    `Cocoon-Bridge` and `Cocoon-Tile-Convention`.

---

## Core Architecture Principles 🏗️

| Principle                   | Description                                                                                                                                                                       | Key Components                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Host, Don't Reimplement** | The vanilla `VS Code` extension host is the runtime. [`Cocoon`][Cocoon] 🦋 owns process startup, initialization data and protocol plumbing, not a second API shim.                | `Source/Bootstrap/Implementation/Cocoon/Main.ts`                                     |
| **Stock Protocol**          | Speak `RPCProtocol` / `MainContext` / `ExtHostContext` loaded from the [`Rest`][Rest] ⛱️ output so the hosted host sees the same wire protocol as `VS Code`.                      | `PersistentProtocol`, `RPCProtocol`, `RegisterMainHandlers`, `Drive`                 |
| **Data In, Not Code**       | Initialization data is synthesized JSON from `product.json` and manifests with environment overrides, or normalized from `LAND_INIT_DATA_FILE`; no extension API is hand-written. | `BuildInitData`, `ScanExtensions`, `LAND_*`                                          |
| **Loopback Only**           | Extension-host IPC uses a private temp socket or named pipe; the [`Vine`][Vine] 🌿 gRPC server binds `127.0.0.1` and the optional `DebugServer` binds `127.0.0.1` only.           | `Source/Protocol/Socket.ts`, `Source/Protocol/Server.ts`, `Source/Debug/Server.ts`   |
| **Production Silence**      | Telemetry is OTLP-only and dev-opt-in; only the opt-in `DebugServer` and OTLP exporter remain, gated by `NODE_ENV`, `Capture` and `Emit`; Rolldown removes dead code.             | `Source/Telemetry/*`, `Source/Debug/Server.ts`, `Source/Configuration/BundlePlan.ts` |

---

## System Architecture 🏗️

```mermaid
graph LR
    classDef rest     fill:#e0f0ff,stroke:#2471a3,stroke-width:2px,color:#001030;
    classDef cocoon   fill:#d0d8ff,stroke:#4a6fa5,stroke-width:2px,color:#001050;
    classDef child    fill:#d4f5d4,stroke:#27ae60,stroke-width:2px,color:#0a3a0a;
    classDef side     fill:#fff3c0,stroke:#f39c12,stroke-width:1px,color:#5a3e00;
    classDef ext      fill:#ebebeb,stroke:#888,stroke-width:1px,stroke-dasharray:5 5,color:#333;

    subgraph REST["Rest 🌊 - Compiled VS Code Tree"]
        Out["Target/Microsoft/VSCode/out<br/>vs/workbench/api/node/extensionHostProcess.js"]:::rest
        Proto["vs/base/parts/ipc + rpcProtocol + extHost.protocol"]:::rest
    end

    subgraph COCOON["Cocoon 🦋 - Single Process"]
        Resolve["ResolveOut - LAND_VSCODE_OUT / @codeeditorland/rest"]:::cocoon
        Init["BuildInitData - product.json + manifests / LAND_INIT_DATA_FILE"]:::cocoon
        Socket["net.Server - Unix socket / named pipe"]:::cocoon
        EH["Vanilla extension host<br/>extensionHostProcess.js (imported in-process)"]:::child
        RPC["RPCProtocol - MainContext handlers<br/>ExtHostWorkspace / Configuration / ExtensionService"]:::child
        Relay["Source/Protocol/Relay.ts<br/>MainContext Relay"]:::cocoon
        Reverse["Source/Protocol/Reverse.ts + EditorFlow.ts<br/>reverse dispatcher"]:::cocoon
        Vine["Source/Protocol/Server.ts<br/>Vine.CocoonService :50052"]:::cocoon
        Debug["Source/Debug/Server.ts - 127.0.0.1:9934 (opt-in)"]:::side
        Telemetry["Telemetry - OTLP only (dev opt-in)"]:::side
    end

    subgraph MOUNTAIN["Mountain ⛰️ - Native Host"]
        M["Vine.CocoonService / Vine.MountainService<br/>ProcessMountainRequest / SendCocoonNotification"]:::ext
    end

    subgraph WIND["Wind 🍃 - Build Defines"]
        Defines["ResolveDefines + BundlePlan"]:::ext
    end

    Out --> Resolve
    Proto --> RPC
    Resolve --> Init
    Init --> Socket
    Socket -- VSCODE_EXTHOST_IPC_HOOK --> EH
    EH <-- PersistentProtocol --> Socket
    Socket --> RPC
    RPC -- activateByEvent --> EH
    RPC <--> Relay
    Relay -- "Vine.CocoonService/ProcessMountainRequest" --> M
    M -- "ProcessMountainRequest / SendMountainNotification / CancelOperation / OpenChannelFromMountain" --> Vine
    Vine --> Reverse
    Reverse --> RPC
    Debug -. introspection .-> EH
    Telemetry -. dev spans/events .-> Debug
    Defines -. build time .-> Resolve
```

**Connection paths:**

| Path                                                       | Protocol / Mechanism                                                                                                                                                                 | Use Case                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [`Rest`][Rest] ⛱️ → [`Cocoon`][Cocoon] 🦋                  | `Target/Microsoft/VSCode/out` (`vs/**`, `product.json`)                                                                                                                              | Vanilla extension host modules and protocol code                                       |
| [`Cocoon`][Cocoon] 🦋 → extension host                     | Private Unix socket / named pipe, in-process import                                                                                                                                  | Same-process vanilla extension host                                                    |
| Extension host ↔ [`Cocoon`][Cocoon] 🦋                     | `PersistentProtocol` + `RPCProtocol`                                                                                                                                                 | `Ready` / `Initialized` handshake and extension activation                             |
| [`Cocoon`][Cocoon] 🦋 → [`Mountain`][Mountain] ⛰️          | HTTP/2 gRPC `Vine.CocoonService/ProcessMountainRequest` (loopback, token, optional TLS)                                                                                              | `MainContext` `Relay` calls                                                            |
| [`Mountain`][Mountain] ⛰️ → [`Cocoon`][Cocoon] 🦋          | HTTP/2 gRPC `Vine.CocoonService/{ProcessMountainRequest,SendMountainNotification,CancelOperation,OpenChannelFromMountain}` on `127.0.0.1` (port `COCOON_GRPC_PORT`, default `50052`) | Reverse calls into `ExtHostContext` proxies                                            |
| [`Cocoon`][Cocoon] 🦋 → [`Mountain`][Mountain] ⛰️ (frames) | `/Vine.MountainService/SendCocoonNotification` (`extensionHostMessage`)                                                                                                              | Raw ext-host frame relay                                                               |
| [`Cocoon`][Cocoon] 🦋 → DebugServer client                 | HTTP on `127.0.0.1:9934` (`DebugServer=cocoon` or `both`)                                                                                                                            | `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes` |
| [`Cocoon`][Cocoon] 🦋 → OTLP collector                     | HTTP `POST /v1/traces` to `Pipe`                                                                                                                                                     | Dev-only opt-in span export                                                            |
| [`Wind`][Wind] 🍃 → [`Cocoon`][Cocoon] 🦋 build            | `ResolveDefines` import at build time                                                                                                                                                | Shared bundler define vocabulary                                                       |

---

## Key Components 🧩

| Component                | Path                                                                                       | Description                                                                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Main Entry               | `Source/Bootstrap/Implementation/Cocoon/Main.ts`                                           | Composition root: resolves the [`Rest`][Rest] ⛱️ output, builds `InitData`, selects hosting/transport, starts the [`Vine`][Vine] 🌿 server on the listener path, imports the vanilla extension host, speaks `RPCProtocol` and drives activation. |
| Port                     | `Source/Bootstrap/Implementation/Cocoon/Port.ts`                                           | `RunPort` - shared `Ready` -> `InitData` -> `Initialized` -> `RPCProtocol` handshake over a `MessagePortLike`.                                                                                                                                   |
| Hosting                  | `Source/Bootstrap/Implementation/Cocoon/Hosting.ts`                                        | `HostingPlan` - runtime hosting selection (`CocoonInProcess` default, `CocoonChild`, `WebWorker`, `ServerChild`, `None`, `WASM`/unsupported).                                                                                                    |
| Hosting Variants         | `Source/Bootstrap/Implementation/Cocoon/{Child,Worker,Stdio}.ts`                           | `RunChild`, `RunWorker` and `RunStdio` for the explicit child, worker and stdio hosting variants.                                                                                                                                                |
| Lifecycle                | `Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts`                                      | Exit-code naming, termination budget, parent watch and child terminate helpers.                                                                                                                                                                  |
| MainContext              | `Source/Protocol/MainContext.ts`                                                           | `MainContext` classification, native bootstrap replies, `Ledger` and handler registration.                                                                                                                                                       |
| Relay                    | `Source/Protocol/Relay.ts`                                                                 | `CreateRelay` - route-aware gRPC transport to [`Mountain`][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest`.                                                                                                                           |
| Reverse Bridge           | `Source/Protocol/Reverse.ts`                                                               | Reverse dispatcher - `cocoon:notify`/`cocoon:request` methods mapped onto `ExtHostContext` proxies, backed by generated route tables.                                                                                                            |
| [`Vine`][Vine] 🌿 Server | `Source/Protocol/Server.ts`                                                                | Cocoon-side `Vine.CocoonService` HTTP/2 gRPC server, token check, cancellation and ext-host frame relay.                                                                                                                                         |
| Editor Flow              | `Source/Protocol/EditorFlow.ts`                                                            | Full-state editor/selection/active-editor/tab mirror and state machine.                                                                                                                                                                          |
| Drive                    | `Source/Protocol/Drive.ts`                                                                 | `Drive`/`DriveCalls`/`DeltaCalls` - initializes workspace/configuration, starts the extension host, activates events, applies extension deltas.                                                                                                  |
| InitData                 | `Source/Protocol/InitData.ts`                                                              | `BuildInitData`/`NormalizeInitData`/`VerifyCommit`/`VerifyPackaging` - init payload, extension scan, explicit defaults.                                                                                                                          |
| [`Rest`][Rest] ⛱️        | `Source/Protocol/Rest.ts`                                                                  | `ResolveOut` - [`Rest`][Rest] output resolution.                                                                                                                                                                                                 |
| Socket                   | `Source/Protocol/Socket.ts`                                                                | `PipePath`/`Listen`/`TransportPlan`/`SocketSource`/`Inherited` - IPC listener and transport selection.                                                                                                                                           |
| Handshake                | `Source/Protocol/Handshake.ts`                                                             | `CreateHandshake` - `Ready` -> `Initialized` -> `RPC` state machine.                                                                                                                                                                             |
| Tiles                    | `Source/Protocol/Tiles.ts`                                                                 | `CocoonTiles` (12 rows: 5 `DriveCalls` + 1 `DeltaCalls` + 6 `Native`), registry API and `InitDataDefaults`.                                                                                                                                      |
| Reverse Defaults         | `Source/Protocol/ReverseDefaults.ts`                                                       | Buffer/`SerializableObjectWithBuffers` helpers and extension-host lifecycle/storage-flush state machine.                                                                                                                                         |
| Latency                  | `Source/Protocol/Latency.ts`                                                               | `LatencyBudgets` and `Measure`.                                                                                                                                                                                                                  |
| Generated Tables         | `Source/Protocol/Generated/ReverseRoutes.ts`, `Source/Protocol/Generated/ReversePolicy.ts` | Generated reverse-route table (`Maintain Codegen Reverse`) and authored reverse-route policy with derived route facts.                                                                                                                           |
| Bridge                   | `Source/Bridge/MainContext.ts`                                                             | `RegisterBridge` - generated `MainContext` handlers forwarding `Relay` calls to [`Mountain`][Mountain] ⛰️.                                                                                                                                       |
| Build Configs            | `Source/Configuration/`                                                                    | `Source/Configuration/Route.ts`, `Source/Configuration/Variants.ts` and `Source/Configuration/BundlePlan.ts`; compiled to `Configuration/` by `Rest Compile` (OXC).                                                                              |
| Bundle Plan              | `Source/Configuration/BundlePlan.ts`                                                       | Writes the define (`KEY=VALUE`) and target (`ENTRY`/`OUTFILE`) files from `BundleTarget`, `ResolveDefines` and `CocoonTierDefine` for `Rest Bundle`.                                                                                             |
| Hooks                    | `Source/Hooks/`                                                                            | Optional `Telemetry`/`Debug`/`DevLog` hooks gated by `LAND_COCOON_HOOKS` (`none`, or a comma-separated hook list; unset/empty enables all).                                                                                                      |
| Telemetry                | `Source/Telemetry/OTLPBridge.ts`, `Source/Telemetry/Configuration.ts`                      | Dev-only opt-in `resourceSpans` export with `CaptureSpan`, `WithSpan` and `TraceIdentifier`; `Emit`/`Capture`/`Pipe` environment configuration.                                                                                                  |
| Debug Server             | `Source/Debug/Server.ts`                                                                   | Opt-in loopback HTTP inspection surface on `127.0.0.1:9934` with `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes`.                                                                                         |
| Dev Log                  | `Source/Services/Dev/Log.ts`                                                               | `Trace`-filtered `[DEV:<TAG>]` logger mirrored from [`Mountain`][Mountain] ⛰️'s `dev_log!`.                                                                                                                                                      |
| LandFix Log              | `Source/Utility/Land/Fix/Log.ts`                                                           | `Mend`-controlled structured `[LandFix:<Tag>]` logger that survives console dropping.                                                                                                                                                            |
| Export                   | `Source/Export.ts`                                                                         | [`Cocoon`][Cocoon] 🦋 export dialect and payload contract declarations scanned by [`Exchange`][Exchange] 🔁.                                                                                                                                     |
| Run Script               | `Source/Run.sh`                                                                            | Dev compile + watch entry (`pnpm Run`).                                                                                                                                                                                                          |
| Prepublish Script        | `Source/prepublishOnly.sh`                                                                 | Variant build: `Rest Compile` (OXC) of `Source/Configuration` and `Source`, then the self-contained bootstrap bundle through `Rest Bundle` (Rolldown).                                                                                           |
| Smoke Script             | `Source/Smoke.mjs`                                                                         | Builds every variant, runs R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes, writes `Target/receipts/Build.json`.                                                                                                                                     |
| Element Card             | `Template.rs`                                                                              | Index-card renderer for the Element (`🦋`).                                                                                                                                                                                                      |

---

## Project Structure 🗺️

```text
Element/Cocoon/
├── Configuration/                  # Compiled config output (Rest Compile / OXC)
│   ├── BundlePlan.js
│   ├── Route.js
│   ├── Variants.js
│   └── Generated/                  # Empty; Maintain owns Source/Protocol/Generated/MainThreadProtocol.ts
├── Documentation/                  # GitHub docs (Architecture, DeepDive, plans) and Rust notes
├── Model/
│   └── Changes.md                  # Generated change projection (do not edit)
├── Source/
│   ├── Bootstrap/Implementation/Cocoon/
│   │   ├── Main.ts                 # Composition root / single-process host
│   │   ├── Port.ts                 # Shared Ready/InitData/Initialized/RPC handshake
│   │   ├── Hosting.ts              # HostingPlan
│   │   ├── Child.ts                # RunChild (LAND_EXTHOST_CHILD=1)
│   │   ├── Worker.ts               # RunWorker (worker_threads + MessagePort)
│   │   ├── Stdio.ts                # RunStdio (stdio-framed child)
│   │   └── Lifecycle.ts            # Exit codes, termination budget, parent watch
│   ├── Bridge/MainContext.ts       # RegisterBridge (Relay-forwarding handlers)
│   ├── Configuration/
│   │   ├── Route.ts                # Route record and Vine/Mountain policy mirror
│   │   ├── Variants.ts             # Content, hosting and transport variants
│   │   └── BundlePlan.ts           # Bundle define/target plan for Rest Bundle
│   ├── Debug/Server.ts             # Loopback DebugServer
│   ├── Hooks/                      # Telemetry/Debug/DevLog hooks (LAND_COCOON_HOOKS)
│   ├── Protocol/
│   │   ├── MainContext.ts          # MainContext classification + Ledger
│   │   ├── Relay.ts                # Route-aware gRPC to Mountain
│   │   ├── Reverse.ts              # Reverse dispatcher (Mountain/Sky -> ExtHostContext)
│   │   ├── Server.ts               # Vine.CocoonService server + ext-host frame relay
│   │   ├── Drive.ts                # ExtHostContext drive calls
│   │   ├── EditorFlow.ts           # Editor/selection/tab mirror + state machine
│   │   ├── InitData.ts             # BuildInitData / NormalizeInitData / Verify*
│   │   ├── Rest.ts                 # ResolveOut
│   │   ├── Socket.ts               # PipePath / Listen / TransportPlan / SocketSource
│   │   ├── Handshake.ts            # Ready -> Initialized -> RPC state machine
│   │   ├── Tiles.ts                # CocoonTiles + InitDataDefaults
│   │   ├── ReverseDefaults.ts      # Buffers, terminate frame, lifecycle/storage flush
│   │   ├── Latency.ts              # LatencyBudgets + Measure
│   │   └── Generated/              # ReverseRoutes.ts (generated), ReversePolicy.ts (authored)
│   ├── Services/Dev/Log.ts         # Tag-filtered dev logger
│   ├── Telemetry/                  # OTLP configuration and span exporter
│   ├── Utility/Land/Fix/Log.ts     # LandFix structured logger
│   ├── Export.ts                   # Export dialect and payload contracts
│   ├── Run.sh                      # Dev compile + watch (pnpm Run)
│   ├── prepublishOnly.sh           # Variant build script
│   └── Smoke.mjs                   # Variant/route smoke + Build receipt
├── Test/                           # Test gates (20 files)
├── Template.rs                     # Element index card
├── package.json
├── tsconfig.json
├── tsconfig.check.json
├── vitest.config.ts
├── CHANGELOG.md
└── README.md
```

---

## In the Land Project 🔌

[`Cocoon`][Cocoon] 🦋 is the `Node.js` extension host of the [**Land**][Land] 🏞️
Code Editor. [**Rest**][Rest] ⛱️ compiles the `VS Code` tree;
[`Cocoon`][Cocoon] 🦋 hosts its vanilla extension host in a single process and
supplies the initialization data and main-thread protocol plumbing.
[`Cocoon`][Cocoon] 🦋 hosts the VS Code (JavaScript/TypeScript) extension host;
[**Grove**][Grove] 🌳 is the Rust/WebAssembly extension host for native
extensions:

| Role                    | Language                   | Runtime                   | Isolation                            |
| ----------------------- | -------------------------- | ------------------------- | ------------------------------------ |
| [**Cocoon**][Cocoon] 🦋 | `TypeScript`, `JavaScript` | `Node.js`, single process | In-process host + loopback IPC/Vine  |
| [**Grove**][Grove] 🌳   | `Rust`                     | `Wasmtime` sandbox        | Extension host for native extensions |

> [!NOTE]
>
> [`Mountain`][Mountain] ⛰️ owns policy, state, and the health monitor. A crash
> in the hosted extension host exits the [`Cocoon`][Cocoon] 🦋 process;
> [`Mountain`][Mountain] ⛰️ restarts it. [`Rest`][Rest] ⛱️ owns the compiled VS
> Code tree, including `extensionHostProcess.js`, `RPCProtocol`, `MainContext`
> and `ExtHostContext`. The [`Vine`][Vine] 🌿 gRPC contract between
> [`Mountain`][Mountain] ⛰️ and [`Cocoon`][Cocoon] 🦋 is loopback-only and
> token-authenticated, with optional TLS on outbound Relay;
> [`Cocoon`][Cocoon] 🦋's inbound `Vine.CocoonService` server is cleartext
> HTTP/2 on loopback with the `x-vine-auth-token` check. [`Grove`][Grove] 🌳 is
> the separate Rust/WASM extension host (`Provides: ["extension-host"]`,
> Wasmtime capability sandbox); it does not replace [`Cocoon`][Cocoon] 🦋's Node
> host for npm-based extensions.

### Integration 🔗

| Consumer                    | How [`Cocoon`][Cocoon] 🦋 is Used                                                                                                                                                                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [**Rest**][Rest] ⛱️         | Provides the compiled `VS Code` output (`Target/Microsoft/VSCode/out`, including `extensionHostProcess.js` and the protocol modules) that [`Cocoon`][Cocoon] 🦋 hosts.                                                                                                                                                      |
| [**Wind**][Wind] 🍃         | Supplies `ResolveDefines` and build configuration helpers imported by `Source/Configuration/BundlePlan.ts`.                                                                                                                                                                                                                 |
| [**Mountain**][Mountain] ⛰️ | Native shell that runs [`Cocoon`][Cocoon] 🦋 as its `Node.js` extension host; [`Cocoon`][Cocoon] hosts the vanilla extension host in-process, serves `Vine.CocoonService` on loopback, relays `MainContext` calls to [`Mountain`][Mountain]'s `ProcessMountainRequest`, and exposes `DebugServer` / telemetry when enabled. |
| [**Common**][Common] 🧑🏻‍🏭     | Owns the shared build define vocabulary mirrored into [`Wind`][Wind] 🍃's `Defines.ts`.                                                                                                                                                                                                                                     |
| [**Grove**][Grove] 🌳       | Rust/WASM extension host (native extensions).                                                                                                                                                                                                                                                                               |
| [**Sky**][Sky] 🌌           | Workbench whose extension-facing API is provided by the hosted vanilla extension host.                                                                                                                                                                                                                                      |

---

## Getting Started 🚀

### Prerequisites 📦

- **Node.js** 24.22.3 or later (required by `@codeeditorland/rest`; the package
  declares `engines.node >= 24`)
- **pnpm** (monorepo package manager)
- A compiled `VS Code` tree from [`Rest`][Rest] ⛱️, or `LAND_VSCODE_OUT`
  pointing at a directory that contains
  `vs/workbench/api/node/extensionHostProcess.js`

### Build 📦

```bash
cd Element/Cocoon
pnpm install
pnpm run type-check
pnpm run prepublishOnly
pnpm run smoke   # variants + R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes + Build.json
pnpm run gate    # test + type-check + smoke
```

`pnpm run gate` is the single local gate (tests, type-check, self-contained
smoke + `Target/receipts/Build.json`). `pnpm Run` (`sh Source/Run.sh`) compiles
configuration and runs `Rest Watch --Input Source --Output Target` for
development. `Source/prepublishOnly.sh` is the variant build: it compiles
`Source/Configuration` with `Rest Compile` (OXC) into `Configuration/`, compiles
`Source/**/*.ts` into `Target/`, and produces the self-contained bootstrap
bundle with `Rest Bundle` (Rolldown) through `Configuration/BundlePlan.js`
(`BundleTarget`, `ResolveDefines`, `CocoonTierDefine`). The
`Configuration/Generated` tree carries no generated table (Maintain Codegen
MainThreadProtocol owns `Source/Protocol/Generated/MainThreadProtocol.ts`); the
build removes generated declaration artifacts (`clean_generated_declarations`).
`Source/prepublishOnly.sh` resolves `RestBinary` from the environment,
[`Rest`][Rest] ⛱️ on `PATH`, or the workspace `Target/debug`/`Target/release`
binaries through `Element/Common/Source/RestBinary.source`; `Source/Run.sh`
checks `RestBinary`, `../../Target/debug/Rest`, `../../Target/release/Rest` and
[`Rest`][Rest] ⛱️ on `PATH`.

### Test 🧪

```bash
# Run the test suite
pnpm test

# Type-check the TypeScript sources
pnpm run type-check

# Smoke-run the bootstrap bundle against a Rest output
LAND_VSCODE_OUT=/path/to/Rest/Target/Microsoft/VSCode/out \
LAND_SHIM_EXIT_AFTER_MS=5000 \
node Target/Bootstrap/Implementation/Cocoon/Main.js
```

The suite covers the protocol handlers, initialization data, handshake, sockets,
relay, reverse dispatch, route parity, variants, boundaries, MainContext
receipts, tiles and runtime (`Test/**/*.test.ts`; sequential runner with 15 s
timeouts in `vitest.config.ts`).

### Runtime Environment ⚙️

| Variable                                                                                                            | Purpose                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `LAND_VSCODE_OUT`                                                                                                   | Root of the compiled `VS Code` tree containing `vs/.../extensionHostProcess.js`                                                |
| `LAND_INIT_DATA_FILE`                                                                                               | Mountain-supplied JSON payload used as `InitData` when the file exists                                                         |
| `LAND_EXTENSION_DIRS`                                                                                               | Comma-separated extension roots to scan (defaults to the [`Rest`][Rest] ⛱️ `extensions/` directory)                            |
| `LAND_STORAGE_HOME`                                                                                                 | Storage root for `globalStorage` / `workspaceStorage` (default temp directory)                                                 |
| `LAND_LOGS_DIR`                                                                                                     | Log directory for the extension host (default temp directory)                                                                  |
| `LAND_ACTIVATE_EVENT`                                                                                               | Activation event passed to `$activateByEvent` (default `*`)                                                                    |
| `LAND_DRIVE_DELAY_MS`                                                                                               | Optional delay before `Drive` calls (default `0`; the `Initialized` handshake already gates readiness)                         |
| `LAND_EXTENSION_DELTA_FILE`                                                                                         | JSON extension delta applied after activation                                                                                  |
| `LAND_EXTHOST_CHILD`                                                                                                | `1` selects the `CocoonChild` hosting variant                                                                                  |
| `LAND_EXTHOST_TRANSPORT`                                                                                            | Explicit transport (`Pipe`, `Bridge`, `InheritedSocket`, `MessagePort`, `Stdio`)                                               |
| `LAND_EXTHOST_SOCKET`                                                                                               | Explicit named pipe or Unix socket path                                                                                        |
| `LAND_EXTHOST_FD` / `VSCODE_EXTHOST_FD`                                                                             | Inherited socket descriptor for `InheritedSocket`                                                                              |
| `LAND_SHIM_EXIT_AFTER_MS`                                                                                           | Auto-exit timer for smoke runs                                                                                                 |
| `LAND_COCOON_HOOKS`                                                                                                 | `none` or a comma-separated subset of `Telemetry`, `Debug`, `DevLog`; unset enables all                                        |
| `LAND_COCOON_VARIANT` / `LAND_COCOON_BUILD`                                                                         | Build variant (`Main` default, `Child`, `Bridge`, `Hooks`, `All`) and build mode (`Source`, `Bundle`, `Both`)                  |
| `LandRoute` / `LandProfile` / `LandShell` / `LandWorkbench` / `LandExtensionHost` / `LandTransport` / `LandCompile` | Route record fields mirrored from [`Vine`][Vine] 🌿; `LandExtensionHost` selects hosting and `LandTransport` selects transport |
| `LAND_MOUNTAIN_GRPC` / `MOUNTAIN_GRPC_HOST` / `MOUNTAIN_GRPC_PORT`                                                  | Relay target; full address overrides host (default `127.0.0.1`) and port (default `50051`)                                     |
| `COCOON_GRPC_PORT`                                                                                                  | [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC listener port on `127.0.0.1` (default `50052`)                                    |
| `VINE_AUTH_TOKEN`                                                                                                   | Per-request `x-vine-auth-token`; server auth is skipped when unset                                                             |
| `MOUNTAIN_ENABLE_TLS` / `MOUNTAIN_TLS_CA`                                                                           | Enable HTTPS and supply the CA for `Remote` relay routes                                                                       |
| `DebugServer`                                                                                                       | `off`, `mountain`, `cocoon` or `both`; `DebugServerPortCocoon` defaults to `9934` (`0` = ephemeral)                            |
| `Trace`                                                                                                             | Tag filter for `CocoonDevLog` (`all`, `short`, or comma-separated tags)                                                        |
| `Mend`                                                                                                              | `LandFixLog` mode (`off`, `short`, `long`) or tag allowlist                                                                    |
| `Capture`, `Emit`, `Pipe`                                                                                           | OTLP telemetry gates and endpoint (`.env.Land.Telemetry`)                                                                      |

### Key Dependencies 🧩

| `@codeeditorland/common` (0.0.1) | Shared contracts, DTOs, telemetry and transport helpers                                 |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| Package                          | Purpose                                                                                 |
| `@codeeditorland/rest` (0.0.1)   | Compiled `VS Code` tree: `extensionHostProcess.js`, `product.json` and protocol modules |
| `@codeeditorland/wind` (0.0.1)   | `ResolveDefines` and shared build configuration helpers                                 |
| `@types/node` (26.6.12)          | Node.js type definitions                                                                |
| `vitest` (5.1.2)                 | Test runner for the Cocoon gates                                                        |

Runtime code uses Node built-ins only; `@codeeditorland/common`,
`@codeeditorland/rest` and `@codeeditorland/wind` are the three package
dependencies.

---

## Security 🔒

[`Cocoon`][Cocoon] 🦋 enforces security at multiple layers:

| Layer                           | Mechanism                                                                                                                                                                                                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **In-Process Host**             | The vanilla extension host is imported into [`Cocoon`][Cocoon] 🦋's single process on the default route and inherits `process.env` plus `LAND_*`/`VSCODE_*` values; [`Cocoon`][Cocoon] does not sandbox it. Cleanup runs on exit or signal.                    |
| **Private IPC**                 | Extension-host IPC uses a random Unix socket in `os.tmpdir()` or a `Windows` named pipe `\\.\pipe\land-exthost-<uuid>`; the socket is removed during cleanup.                                                                                                  |
| **[`Vine`][Vine] 🌿 gRPC Auth** | The inbound `Vine.CocoonService` server checks `x-vine-auth-token` against `VINE_AUTH_TOKEN` with a constant-time compare (skipped when unset); the Relay client sends the same metadata. Remote relay routes require `MOUNTAIN_ENABLE_TLS` and a readable CA. |
| **Loopback Debug Server**       | Binds `127.0.0.1` only and starts only when `DebugServer=cocoon` or `both`; it is never enabled by default.                                                                                                                                                    |
| **Telemetry Gates**             | OTLP is dev-only and opt-in, returning early when `NODE_ENV=production`; `Capture=false` is the master kill switch.                                                                                                                                            |
| **Process Cleanup**             | The composition root's `Cleanup` stops the [`Vine`][Vine] 🌿 server on the listener path and calls the listener cleanup (destroy sockets, close the listener, remove the socket file) on exit, `SIGINT` or `SIGTERM`.                                          |
| **Local Eval Surface**          | `/execute` evaluates JavaScript in the [`Cocoon`][Cocoon] 🦋 process with no isolation or timeout; it is loopback-only and opt-in, and should be treated as a developer tool.                                                                                  |
| **No Embedded Secrets**         | Telemetry endpoints come from the environment (`Pipe`, `Emit`, `Capture`); no credentials are hardcoded.                                                                                                                                                       |

---

## Compatibility 🔌

[`Cocoon`][Cocoon] 🦋 is designed to be compatible with:

| Target                      | Integration                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Node.js**                 | 24.22.3 or later (required by `@codeeditorland/rest`; package `engines.node >= 24`)                                             |
| [**Rest**][Rest] ⛱️         | Consumes the compiled `VS Code` tree under `Target/Microsoft/VSCode/out`                                                        |
| [**Wind**][Wind] 🍃         | Imports `ResolveDefines` and build configuration helpers at build time                                                          |
| [**Mountain**][Mountain] ⛰️ | Runs as the `Node.js` extension host; connects over [`Vine`][Vine] 🌿 gRPC and exposes `DebugServer` and telemetry when enabled |
| [**Common**][Common] 🧑🏻‍🏭     | Shares the build define vocabulary through [`Wind`][Wind] 🍃's `Defines.ts`                                                     |
| [**Grove**][Grove] 🌳       | Rust/WASM extension host (native extensions)                                                                                    |
| [**Sky**][Sky] 🌌           | Workbench whose extensions are served by the hosted vanilla extension host                                                      |

---

## API Reference 📖

- [Documentation Index](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/README.md) 📖
- [Architecture](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/Architecture.md) -
  layer map, startup sequence and data flow
- [DeepDive](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/DeepDive.md) -
  module-level contracts and limits
- [VS Code Validation Checklist](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/VsCodeValidationChecklist.md) -
  parity checks for hosting the vanilla extension host
- [Integration Reference](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/CocoonImplementationPlan.md) -
  Wind/Mountain integration, [`Vine`][Vine] 🌿 contract and variants
- [Implementation Summary](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/CocoonImplementationSummary.md) -
  architecture reference and module-by-module summary
- [Source Reference](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/SourceRefactoringPlan.md) -
  source module map and data flow
- [Source Conventions](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/RefactoringStrategy.md) -
  file, naming and ownership rules
- [Batch and Ownership Map](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/RefactoringBatchPlan.md) -
  module groupings and change boundaries
- [Main Entry Point](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Bootstrap/Implementation/Cocoon/Main.ts) -
  single-process host, `InitData`, protocol handshake and activation
- [Port](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Bootstrap/Implementation/Cocoon/Port.ts) -
  shared handshake over socket, worker and stdio ports
- [MainContext](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/MainContext.ts) -
  classification, native bootstrap replies and `Ledger`
- [Relay](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/Relay.ts) -
  route-aware gRPC transport to [`Mountain`][Mountain] ⛰️
- [Reverse Bridge](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/Reverse.ts) -
  reverse dispatch onto `ExtHostContext` proxies
- [Vine Server](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/Server.ts) -
  inbound `Vine.CocoonService` endpoints and ext-host frame relay
- [Editor Flow](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/EditorFlow.ts) -
  editor, selection and tab state machine
- [Drive](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/Drive.ts) -
  workspace/configuration initialization and extension activation
- [InitData](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Protocol/InitData.ts) -
  initialization payload construction and verification
- [Debug Server](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Debug/Server.ts) -
  loopback HTTP inspection endpoints
- [Telemetry](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Telemetry/) -
  dev-only opt-in `OTLP` bridge
- [Build Configuration](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Configuration/) -
  `Route`, `Variants` and `BundlePlan` (`CocoonTierDefine` defines for
  `Rest Bundle`)
- [Build Script](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/prepublishOnly.sh) -
  release build pipeline and bootstrap bundle
- [Dev Script](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Run.sh) -
  compile and watch development entry
- [Smoke Script](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Smoke.mjs) -
  variant/route smoke and Build receipt
- [Element Card](https://github.com/CodeEditorLand/Cocoon/tree/Current/Template.rs) -
  index-card renderer

---

## Related Documentation 📖

- [Land Documentation](https://github.com/CodeEditorLand/Land/tree/Current/Documentation/GitHub/README.md) -
  complete documentation index
- [CHANGELOG](https://github.com/CodeEditorLand/Cocoon/tree/Current/CHANGELOG.md) -
  version history
- [**Rest**][Rest] ⛱️ - compiled `VS Code` tree and server build pipeline -
  [GitHub](https://github.com/CodeEditorLand/Rest)
- [**Wind**][Wind] 🍃 - service layer and shared build defines -
  [GitHub](https://github.com/CodeEditorLand/Wind)
- [**Common**][Common] 🧑🏻‍🏭 - shared abstract foundation and build define
  vocabulary - [GitHub](https://github.com/CodeEditorLand/Common)
- [**Grove**][Grove] 🌳 - Rust/WASM extension host for native extensions -
  [GitHub](https://github.com/CodeEditorLand/Grove)
- [**Mountain**][Mountain] ⛰️ - native desktop shell and backend -
  [GitHub](https://github.com/CodeEditorLand/Mountain)
- [**Sky**][Sky] 🌌 - workbench UI layer -
  [GitHub](https://github.com/CodeEditorLand/Sky)
- [**Vine**][Vine] 🌿 - gRPC contract (loopback, token, optional TLS) -
  [GitHub](https://github.com/CodeEditorLand/Vine)

---

## License ⚖️

This project is released into the public domain under the **Creative Commons CC0
Universal** license. You are free to use, modify, distribute, and build upon
this work for any purpose, without any restrictions. For the full legal text,
see the
[`LICENSE`](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE) file.

---

## Changelog 📜

Stay updated with our progress! See
[`CHANGELOG.md`](https://github.com/CodeEditorLand/Cocoon/tree/Current/CHANGELOG.md)
for a history of changes.

---

## Funding & Acknowledgements 🙏🏻

[**Land**][Land] 🏞️ is proud to be an open-source endeavor. Our journey is
significantly supported by the organizations and projects that believe in the
future of open-source software.

This project is funded through
[NGI0 Commons Fund](https://NLnet.NL/commonsfund), a fund established by
[NLnet](https://NLnet.NL) with financial support from the European Commission's
[Next Generation Internet](https://ngi.eu) program. Learn more at the
[NLnet project page](https://NLnet.NL/project/Land).

<table>
	<thead>
		<tr>
			<th align="left">
				<strong>
					Land
				</strong>
			</th>
			<th align="left">
				<strong>
					PlayForm
				</strong>
			</th>
			<th align="left">
				<strong>
					NLnet
				</strong>
			</th>
			<th align="left">
				<strong>
					NGI0 Commons Fund
				</strong>
			</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td align="left" valign="middle">
				<a href="https://editor.land">
					<img width="60" src="https://raw.githubusercontent.com/CodeEditorLand/Asset/refs/heads/Current/Logo/Land.svg" alt="Land" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://PlayForm.Cloud">
					<img width="76" src="https://raw.githubusercontent.com/PlayForm/Asset/refs/heads/Current/Logo/PlayForm.svg" alt="PlayForm" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://NLnet.NL">
					<img width="240" src="https://NLnet.NL/logo/banner.svg" alt="NLnet" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://NLnet.NL/commonsfund">
					<img width="240" src="https://NLnet.NL/image/logos/NGI0CommonsFund_tag_black_mono.svg" alt="NGI0 Commons Fund" />
				</a>
			</td>
		</tr>
	</tbody>
</table>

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
