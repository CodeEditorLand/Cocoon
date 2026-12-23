# **Cocoon**

<table>
	<tr>
		<td>
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Update" title="Update" />
				</picture>
			</a>
			<br />
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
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
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Download" title="Download" />
				</picture>
			</a>
		</td>
	</tr>
</table>

The `Node.js` Vanilla Extension Host for Land 🏞️

> **Mountain needs to run `VS Code`'s real extension host, but the host expects
> `VS Code`'s own IPC bootstrap, initialization data and main-thread RPC
> handlers. Without that plumbing it cannot start on its own.**

_"Import the real extension host in-process, speak its `RPCProtocol` handshake,
and let the workbench do the rest."_

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE)
[![Node.js Version](https://img.shields.io/badge/Node.js-24.22.3+-blue.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-blue.svg)](https://www.typescriptlang.org/)
[![Rolldown](https://img.shields.io/badge/Rolldown-1.5.1-yellow.svg)](https://rolldown.rs/)

**[@codeeditorland/cocoon](https://www.npmjs.com/package/@codeeditorland/cocoon)** 📦

---

## Overview 📋

**Cocoon** is the `Node.js` extension host for the **Land** 🏞️ Code Editor. It
does not reimplement the `VS Code` extension API. Instead, it hosts the vanilla
extension host compiled by **Rest** 🌊
(`out/vs/workbench/api/node/extensionHostProcess.js`) in the same process and
speaks the vanilla `RPCProtocol` / `MainContext` protocol with it. The entry
sets `_VSCODE_FILE_ROOT` and imports the compiled extension host directly.

Cocoon is the `JavaScript` and `TypeScript` extension host. **Grove** 🌳 is the
`Rust`/`WebAssembly` extension host for native extensions.

Existing `VS Code` extensions load from their normal folders and manifests. They
call the standard `vscode` API and receive the same activation events, workspace
data, configuration and commands they expect in `VS Code`.

Language servers, formatters, linters and other extensions activate through the
normal extension model. They work with the editor's documents, diagnostics and
commands without a Land-specific adapter.

Extensions that contribute debuggers, color themes, icon themes, snippets and
keybindings are discovered through their manifests. The workbench renders their
contributions the same way it does in `VS Code`.

Cocoon resolves the Rest output (`LAND_VSCODE_OUT`,
`@codeeditorland/rest/Target/Microsoft/VSCode/out`, or sibling `Rest/` /
`Static/Application` paths), builds initialization data from `product.json` and
installed extension manifests, opens a loopback Unix socket (or `Windows` named
pipe), sets `VSCODE_EXTHOST_IPC_HOOK` and `VSCODE_PARENT_PID`, and drives the
handshake: `Ready` → `InitData` → `Initialized` → `RPCProtocol`. Then it runs
`$initializeWorkspace`, `$initializeConfiguration`, `$startExtensionHost` and
`$activateByEvent`. There is no parent/child respawn; Cocoon is the sole
extension host process.

**Cocoon is engineered to:**

1. **Host the Real Extension Host** - Import Rest's compiled
   `extensionHostProcess.js` in-process instead of reimplementing the API
   surface or spawning a second Node process.
2. **Speak the Vanilla Protocol** - Load `PersistentProtocol`, `NodeSocket`,
   `RPCProtocol`, `MainContext` and `ExtHostContext` from the Rest output and
   complete the stock handshake.
3. **Synthesize Initialization Data** - Scan `product.json` and extension
   directories (`LAND_EXTENSION_DIRS`) to build the `InitData` the host expects.
4. **Expose Runtime Introspection** - Optional loopback `DebugServer` (`:9934`)
   and tagged/dev logging for diagnosing the sidecar.
5. **Keep Telemetry and Builds Lean** - `PostHog` is decommissioned; telemetry
   is dev-only and opt-in (`OTLP` for research and local development), with a
   `Rest Compile` (OXC) + `Rest Bundle` (Rolldown) pipeline and a self-contained
   bootstrap bundle.

---

## Plane and ownership 🧭

- **Plane: Product** (host of the vanilla `VS Code` extension host;
  Rest-compiled).
- **Owner:** Cocoon conversion conversation; protocol bridge boundaries under
  `Source/Protocol/`.
- **May read:** observed/classified `RouteState` rows, generated contracts,
  receipts; Water `Target/{Protocol,Coverage,Policy}.json` at test-gate time
  only (`Test/`).
- **May write:** `Source/**`, `Test/**`, authored `Configuration/**` build
  config.
- **Never:** research `Keys`/driver artifacts, `Research/**`, Water crate
  dependencies, local classification ledgers.
- **Gates:** `pnpm test`, `pnpm run type-check` and `pnpm run smoke`; standards
  `Cocoon-Bridge` and Codebase Boundary.

## Key Features 🦋

- **Single-Process Sidecar.**

    `Source/Bootstrap/Implementation/Cocoon/Main.ts` is the composition root
    over
    `Source/Protocol/{Rest,InitData,Socket,Handshake,MainContext,Drive}.ts`. It
    resolves the Rest output, builds `InitData`, opens a private socket, runs
    the `Ready` → `Initialized` → RPC handshake, sets `VSCODE_EXTHOST_IPC_HOOK`
    and imports `vs/workbench/api/node/extensionHostProcess.js` in the same
    process. There is no child spawn and no parent/child relay. The handshake
    has a 30 s default timeout (`DefaultHandshakeTimeoutMs` = `30000`) with
    transport error handling; a stalled handshake calls its timeout callback and
    leaves rejection/transport cleanup to the caller.

- **Stock Protocol.**

    The parent loads `PersistentProtocol`, `NodeSocket`, `VSBuffer`,
    `RPCProtocol`, `MainContext` and `ExtHostContext` from the Rest output.
    `RegisterMainHandlers` delegates to `Source/Protocol/MainContext.ts`:
    `RegisterMainContext` registers a proxy for every `MainContext` identifier
    and resolves every method through `Classify`.

- **Native Bootstrap Replies.**

    Six methods are classified as native overrides on top of the generated
    table: `$getInitialState`, `$getTools`, `$getCommands`, `$getExtension`,
    `$asBrowserUri` and `$logExtensionHostMessage`. `$getCommands` and
    `$getTools` forward through the active Relay hook to Mountain's
    `getCommands`/`getTools` routes so the ext host sees the real command and
    language-model tool registries (`$getTools` records are normalized to the
    ext-host `id`/`modelDescription` DTO shape); they answer `[]` only when no
    Relay hook is registered or Mountain reports the route unmapped.
    `$getInitialState`, `$getExtension`, `$asBrowserUri` and
    `$logExtensionHostMessage` remain local replies.

- **Method Classification and Ledger.**

    Every other method uses the Water Emit generated
    `Configuration/Generated/MainContext.ts` row kind. Every declared method is
    `Relay` by default; `Upstream` is reserved and no longer emitted. Evidence
    is `observed:Harness/Events.json:<key>` when Water `Harness/Events.json`
    records the method pair, else `Rest:extHost.protocol:<key>` (the refreshed
    table is shape-only: 89 shape events, 0 method ports, so all rows carry the
    `Rest:` evidence). The table has `RELAY_COUNT` 565, `UPSTREAM_COUNT` 0, and
    the six native overrides leave 6 `Native`, 559 `Relay`, 0 `Upstream`. An
    undeclared method gets an explicit `Discard` with a
    `Cocoon:MainContext:Unknown:<surface>/$<method>` reason. Calls and per-kind
    counts are recorded in the `Ledger`.

- **Route-Aware Relay.**

    `Relay` calls forward through `Source/Protocol/Relay.ts` `CreateRelay()`
    (wired in `Main.ts` via `Bridge/MainContext.ts`). They use a route-aware
    HTTP/2 gRPC call to Mountain's `Vine.CocoonService/ProcessMountainRequest`
    with the `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN`. The address
    comes from `MOUNTAIN_GRPC_HOST`/`MOUNTAIN_GRPC_PORT` or
    `LAND_MOUNTAIN_GRPC`. The route record (`LandRoute`/`LandProfile`/
    `LandShell`/`LandWorkbench`/`LandExtensionHost`/`LandTransport`/`LandCompile`)
    selects the same policy table as Vine `Configuration/Source/Route.rs`.
    `Disabled` rejects `Relay:Policy:Disabled:<route>`. `Loopback` and `Bridge`
    refuse non-loopback before a socket and require the token. `Remote` allows
    non-loopback but requires `MOUNTAIN_ENABLE_TLS` and a readable
    `MOUNTAIN_TLS_CA` (`rejectUnauthorized: true`). A Mountain `RPCError` frame,
    non-zero `grpc-status`, connect error or timeout rejects with an explicit
    `Relay:<kind>:<detail>` error and records
    `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` in the
    ledger, except Mountain's `-32601`/`Unimplemented`/`Method ... not found`
    for an unmapped method, which records
    `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
    resolves `undefined`. `RelayMethod` maps dialogs to `UserInterface.Show*`,
    document/search methods to their Mountain route names and SCM/QuickDiff
    methods to `$scm:<method>`. Its `MethodTable` maps shape-aware
    `<Shape>/$<method>` names, including
    `MainThreadTreeViewsShape/$resolveDropFileData` ->
    `$tree:resolveDropFileData`; `RelayParameters` normalizes positional
    ext-host arguments into Mountain's object payloads (`$readFile` -> `{uri}`,
    `$writeFile` -> `{content, uri}`, ...). Maintain's `Derive::Relay` and
    `Test/RelayTable` read this 67-entry table and validate every key against
    the generated `MainContext.ts` (89 shapes / 565 methods) and every value
    against the Mountain wire vocabulary (62 resolve, 5 known unresolved keys
    are reported, never guessed).

- **Reverse Bridge.**

    `Source/Protocol/Reverse.ts` dispatches Mountain/Sky calls that arrive
    through the `cocoon:notify` / `cocoon:request` IPC bridges into the hosted
    ext-host `ExtHostContext` proxies. Phase 1a derives the parity manifest from
    the policy's authored tables plus Rest proxies/schemas and a sender scan:
    `Source/Protocol/Generated/ReversePolicy.ts` carries the authored
    `RouteKeyGroups` (407 keys), `RouteBindings` (207 routes) and
    `RouteKindOverrides` (49 routes), and holds the generated `RouteFacts`
    output (688 rows: 347 notifications, 341 requests, 684 distinct keys);
    `Maintain Codegen Reverse` renders
    `Source/Protocol/Generated/ReverseRoutes.ts` with the same counts;
    `Test/Protocol/ReverseRoutes.test.ts` checks parity with the live tables and
    `ReverseAudit.test.ts` imports the shared policy. The sender scan resolves
    `Forward::Request_Method_With_Handle` and `Resolve::Fn` language-feature
    sends, so the two prepare-hierarchy and eight resolve routes are
    sender-witnessed instead of allowlisted. The table dispatches to
    the ext-host `ExtHostContext` proxies: the `webview.*` routes (`message`,
    `dispose`, `viewState`, `resolveView`, `deserialize`), `progress.cancel`,
    `configuration.changed`/`configuration.change`, `$deltaWorkSpaceFolders`
    (workspace seeded from `LAND_INIT_DATA_FILE`), `$activateByEvent`,
    `$deltaExtensions`, `tree.handleDrag`/`handleDrop`/ `releaseDragOperation`,
    the `scm.*` and quick-diff provider routes,
    `ExtHostCustomEditors$onSaveCustomDocument`/`resolveCustomEditor`,
    `debug.focusStackFrame`, the task routes (`ExtHostTask$*` and `TaskFlow`),
    the `test.*` and `quickInput.*` polling/resolution routes, the `fs.*`
    file-system routes, terminal routes, the language-feature
    `$provide*`/`$prepare*` set, and the language-id, syntax-highlighting
    theme-change and secret-change families; the `$onWillRunFileOperation`
    participant request; language-feature resolve/release and inline-completion
    lifecycle routes plus the three workbench language-feature callbacks
    (`$supportsAutomaticNewSymbolNamesTriggerKind`, `$setWordDefinitions`,
    `$acceptInlineCompletionsUnificationState`); language-model
    model/access/tool notifications;
    workspace-trust and MCP routes; and the storage, telemetry, tunnel,
    browser/CDP, debug-visualizer and edit-session callbacks. The reverse bridge
    also maps dynamic auth-provider notifications, MCP transport routes
    (`$startMcp`, `$substituteVariables`, `$expandEnvironmentVariables`,
    `$resolveMcpPolicyVariables`, `$waitForInitialCollectionProviders`),
    notebook serializer/status-bar/delta routes
    (`ExtHostNotebook$dataToNotebook`, `notebookToData`,
    `provideNotebookCellStatusBarItems`, `releaseNotebookCellStatusBarItems` and
    their `notebook.*` aliases), binary chat data-part revival for
    `$startChatRequest`/`$acceptResponsePart`, and the dual-shape paste/drop,
    hierarchy, semantic-token-release and lifecycle language-feature routes. The
    grouped low-frequency callbacks (status-bar static entries, output
    `$setVisibleChannel`, share/canonical-URI providers, webview
    `$onMissingCsp`, native window-handle changes, workspace folder locations
    and text-search results, task
    `$resolveTask`/`$resolveVariables`/`$findExecutable`/`$jsonTasksSupported`
    and problem-matcher start/end notifications, with bare and
    `ExtHost*$*`/`ExtHostTaskService$*` aliases), comments
    `provideCommentingRanges`/thread-template/reaction/set-active routes, with
    senders for status-bar startup replay, output reveal/close/dispose
    visibility, webview `$onMissingCsp`, native window-handle focus changes,
    workspace folder locations and local-task problem-matcher start/end
    (share/text-search-result and ext-host task-resolver helpers remain
    sender-less and documented; the canonical-URI sender
    `WorkspaceProvider.ProvideCanonicalUri` and the edit-session-identity
    senders `$onWillCreateEditSessionIdentity` / `$getEditSessionIdentifier` /
    `$provideEditSessionIdentityMatch` are wired), authentication
    session/dynamic-provider routes, notebook search/execute/cancel routes,
    testing follow-up/result routes, SCM
    input-box/selected-repository/resource-command routes, power/logger/debug
    callbacks and the debug session-rename callback. Depth senders cover power
    battery/thermal/lock/suspend/resume/shutdown (the speed-limit callback has
    an exposed sender with no caller yet), logger `$setLogLevel`, debug session
    rename, comments trait callers, authentication/notebook trait callers and LF
    registration metadata. The remaining callback routes are: TreeView
    checkbox/`$hasResolve`, quick-diff diff information,
    data-channel/link-presentation callbacks, profile-content handlers,
    custom-editor navigation/view-state, LF word definitions and
    inline-completion unification state, embedding-model and AI settings-search
    events, URI opener `$canOpenUri`/`$openUri`, `$activate`, and notebook
    serializer save/kernel-source-action/variables/ renderer-message routes
    (with `notebook.*`, `comments.*`, `quickDiff.*`, `dataChannels.*`,
    `profileContent.*`, bare `$` and `ExtHost*$*` aliases). The tables hold 347
    notifications and 341 requests (684 distinct keys). The profile-content and
    custom-editor navigation/view-state routes are mapped but have no
    Mountain/Sky caller yet (see the `MainThreadServices` and
    `CustomEditorProvider` Limits). The window focus/active routes
    (`$onDidChangeWindowFocus`/`$onDidChangeWindowActive`), the
    editor-inset callbacks (`ExtHostEditorInsets$*`/`editorInsets.*`), the bare
    `$acceptEditorTabModel`/`$acceptTabGroupUpdate`/`$acceptTabOperation`
    aliases and the extension test-runner requests
    (`$extensionTestsExecute`/`$test_latency`/`$test_up`/`$test_down`) are
    mapped; `$resolveAuthority`, `$getCanonicalURI`, `$startExtensionHost`,
    `$setRemoteEnvironment`, `$updateRemoteConnectionData` and
    `$initializeWorkspace` remain documented workbench-only callbacks, and
    `$saveNotebook` has no Mountain caller. `ReverseAudit` narrows the remaining
    workbench-only families per method (`WorkbenchOnlyReasons` is empty; 15
    files / 77 methods live in `WorkbenchOnlyFileMethods`), and the
    canonical-URI/edit-session senders use the existing workspace routes. The
    following bridge features do not add reverse routes: `EditorFlow` maps Sky's
    per-tab `AnyInputDto` descriptors to `TabInputKind`, `TreeItemOf` preserves
    a `{ light, dark }` icon pair as `icon` + `iconDark`, and the
    `ExtHostNotebookDocuments$acceptModelChanged` override revives kind 8/9
    notebook output buffers (`VSBuffer`) and wraps `{ rawEvents, versionId }` in
    `SerializableObjectWithBuffers` while forwarding dirty/metadata. The
    following bridge features also do not add reverse routes: `Relay` maps
    `showTextDocument` replies to the ext-host `land-editor-<n>` id
    (null/`{success:false}`/error replies resolve `undefined`) and normalizes
    `$showTextDocument`/ `$tryShowTextDocument` options (`position` -> 1-based
    `viewColumn`, `selection`, `pinned`, `preserveFocus`); `url:openExternal`
    stays the URI-opener route while Mountain's `WindowUI` sends external
    `env.openExternal` schemes straight to `NativeHost/OpenExternal`; message
    actions return the numeric `handle`/index or `null` on dismissal; and
    `$onDidChangeBreakpoints` carries `{ added, changed: [], removed }`. The
    tables hold 347 notifications and 341 requests (684 distinct keys). The
    `ExtHostNotebookDocuments$acceptModelChanged` override also revives kind-1
    `ModelChange` cell-output `valueBytes` in addition to the kind 8/9
    output-item normalization, and the tables hold 347 notifications and 341
    requests (684 distinct keys). The semantic-token `previousResultId` coercion
    is append-only in `Reverse.ts`; the tables hold 347 notifications and 341
    requests (684 distinct keys). `Reverse.ts` carries a doc correction for AI
    settings-search cancellation. Verification status: these edits are
    static-only; no build, typecheck or test has exercised them. Reverse limits:
    `test.startContinuousRun` is held open by the per-request token and capped
    by the 30 s `cocoon:request` timeout; a token in a non-final argument
    position (e.g. `tree.handleDrop`) serializes as a plain
    `{ isCancellationRequested: false }` object; a keys-only
    `configuration.change` is acknowledged without firing
    `onDidChangeConfiguration` (the provider write already sends the full
    `configuration.changed`); and `$deltaWorkSpaceFolders` without a `workspace`
    field needs a workspace seeded from `LAND_INIT_DATA_FILE`. Unmapped methods
    answer explicit `Cocoon:Reverse:UnmappedRequest/Notification:<method>`
    errors; known-method failures wrap as
    `Cocoon:Reverse:Failed:<method>:<detail>`.

- **Drive and Extension Deltas.**

    `Drive` calls `$initializeWorkspace`, `$initializeConfiguration`,
    `$acceptConfigurationChanged` (initial configuration data + empty change,
    and runtime updates through `ApplyConfigurationChange`),
    `$startExtensionHost` and `$activateByEvent` using `LAND_ACTIVATE_EVENT`
    (default `*`; delay `LAND_DRIVE_DELAY_MS` or 300 ms). `ExtensionDelta` /
    `ApplyExtensionDelta` compute and send the vanilla
    `IExtensionDescriptionDelta` through `$deltaExtensions`. `InitData`
    propagates `landConfiguration` (configuration data/keys) along with
    workspace folders and extension deltas when Mountain supplies it;
    `NormalizeInitData` normalizes every configuration scope (`defaults`,
    `policy`, `user`, `workspace`, `folders`, `overrides`) and leaves an absent
    `landConfiguration` absent. `LAND_EXTENSION_DELTA_FILE` applies a JSON next
    snapshot after activation. `ConfigurationInspect(Key, Data?)` returns the
    vanilla inspect shape (`value`/`defaultValue`/`userValue`/`workspaceValue`/
    `workspaceFolderValue`/`memoryValue`). `VerifyCommit(InitData, Out)` refuses
    a commit mismatch (`Cocoon:InitData:VersionMismatch:<init>:<product>`)
    before hosting. `VerifyPackaging(Out)` requires the Rest tree `package.json`
    to be `type: "module"` with `main` under `out/`
    (`Cocoon:Packaging:Esm:`/`:Main:`).

- **Telemetry Observer.**

    A `Telemetry` observer on `RegisterMainContext` (forwarded from `Main.ts` to
    `Hooks/Telemetry` `LogEvent`) maps `$publicLog`/`$publicLog2` to
    `maincontext.<Method>` spans without changing their generated
    classification.

- **Shared Lifecycle.**

    `Lifecycle.ts` carries `ExitCodeName` (55/81/signal, used in Worker/Stdio
    exit logs), `TerminationBudgetMs`, `ReconnectionGraceMs` and `WatchParent`
    (also embedded in the stdio child with stdin-end exit and
    `VSCODE_PARENT_PID` polling). The `Ready` → `Initialized` → RPC switch is
    shared through `Port.RunPort` (socket path, Worker MessagePort and Stdio
    child); closing the port clears the process-wide Relay capture through
    `ResetRelayState` so provider registrations, queued events and pending
    quick-input promises do not leak into the next session. `Main.ts` is a
    composition root with no handshake logic of its own.

- **Initialization Data Synthesis.**

    `Source/Protocol/InitData.ts` `BuildInitData` honors `LAND_INIT_DATA_FILE`.
    Otherwise it reads `product.json`, scans extension roots from
    `LAND_EXTENSION_DIRS` (or the Rest `extensions/` directory), creates storage
    and log directories (`LAND_STORAGE_HOME`, `LAND_LOGS_DIR`), seeds telemetry
    identifiers and falls back to `ProductVersion` or `1.118.0`.
    `ResolveLanguage` mirrors Mountain's `EnvironmentProvider` precedence
    (`VSCODE_NLS_CONFIG` → `VSLANG` → `LC_ALL` → `LANG`, default `en`) and
    `ResolveUriScheme` prefers the runtime `ProductUrlProtocol` over
    `product.json`; both fill `environment.appLanguage`/`appUriScheme` and the
    init-data lifecycle advances `InitDataBuilt` → `LanguageResolved` →
    `UriSchemeResolved` → `Delivered`.

- **Process Lifecycle.**

    `SIGINT`, `SIGTERM` and timed exit run `Source/Protocol/Socket.ts`
    `Cleanup`, which destroys sockets, closes the listener and removes the
    socket file. `LAND_SHIM_EXIT_AFTER_MS` adds a timed smoke-test exit. Because
    the host runs in-process, an extension-host crash exits Cocoon and
    Mountain's health monitor owns restart.

- **Loopback Debug Server.**

    `Source/Debug/Server.ts` starts only when `DebugServer=cocoon` or `both`
    (default port `9934`, `DebugServerPortCocoon`). `Main.ts` wires it at
    startup so `/health` carries `bridge.MainContext` (the `MainContext` ledger
    snapshot: `Native`, `Relay`, `Upstream`, `Discard`, `Generated` summary,
    per-surface counts and recorded non-native reasons). It exposes `/health`,
    `/layers`, `/execute`, `/extensions`, `/commands`, `/command` and
    `/processes` over `127.0.0.1` only. `RegisterHooks` late-binds extension,
    command and health hooks.

- **Dev-Only Telemetry.**

    `PostHog` is decommissioned and no longer an active pipe. `OTLP` remains for
    research and opt-in local development: it POSTs `resourceSpans` to `Pipe`
    (default `http://127.0.0.1:4318`) and returns early when
    `NODE_ENV=production`. `Capture` (master kill switch) and `Emit` gate it.
    Span timestamps are Unix-epoch nanoseconds (`Date.now() * 1_000_000`).

- **Structured Logging.**

    `CocoonDevLog` filters `[DEV:<TAG>]` lines through the `Trace` environment
    variable (`all`, `short`, or a comma-separated tag list). `LandFixLog`
    writes `[LandFix:<Tag>]` lines controlled by `Mend` (`off`, `short`, `long`,
    or a tag allowlist) and survives the minified production bundle.

- **Build Variants.**

    `Source/Configuration/Route.ts` owns the route record and Vine policy mirror
    (`RouteFromEnv`, `RoutePolicies`, `PolicyOf`, `AllowsPeer`, `TLSEnabled`).
    It maps the **39 build profiles** (including `oxc-bundle` / `swc-bundle`)
    and 13 `.env.Land.*` overlays onto the **23 canonical Mountain presets**
    (`ProfilePresets`, `Overlays`, `MountainPresets`).
    `Source/Configuration/Variants.ts` preserves every Cocoon build
    configuration as a mapping: `Main` (full sidecar composition root), `Child`
    (`LAND_EXTHOST_CHILD=1`, `Bootstrap/Cocoon/Child.ts`: `_VSCODE_FILE_ROOT` +
    `extensionHostProcess.js`), `Bridge` (`Bridge/MainContext.ts`: generated
    `MainContext` handlers forwarding `Relay` calls to Mountain), `Hooks`
    (`Hooks/{Telemetry,Debug,DevLog}.ts`, gated by `LAND_COCOON_HOOKS`),
    `Bundle` (`Rest Bundle` / Rolldown production single-file) and `Source`
    (unminified dev files). It also maps `HostingVariants` (`ServerChild`,
    `CocoonChild`, `CocoonInProcess`, `WebWorker`, `WASM`, `None`) and
    `TransportVariants` (`Pipe`, `InheritedSocket`, `MessagePort`, `Bridge`,
    `Stdio`). Runtime selection is explicit through
    `Bootstrap/Cocoon/Hosting.ts` `HostingPlan()` and `Protocol/Socket.ts`
    `TransportPlan()`/`SocketSource()`. `CocoonInProcess` runs in-process.
    `CocoonChild` delegates to `RunChild` (or `RunStdio` for `Stdio`).
    `WebWorker` runs `Worker.ts` `RunWorker` (a `worker_threads` Worker hosting
    the Node `extensionHostProcess.js` entry over MessagePort; requires the
    `MessagePort` transport, else
    `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`). The browser DOM
    variant (`vs/workbench/api/worker/extensionHostWorker.js`, which expects DOM
    `Worker` globals and the browser ESM bootstrap) is not wired: no browser
    Worker bundle or DOM `MessagePortLike` host exists, and `Port.ts` documents
    this as an explicit limit. `ServerChild` reports External (vanilla server
    owns the extension host) and returns. `None` logs and returns. `WASM` throws
    `Cocoon:Hosting:WASM:Unsupported`. `Pipe`/`Bridge` listen on
    `LAND_EXTHOST_SOCKET`/`PipePath()`. `InheritedSocket` wraps
    `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected `net.Socket` with no
    listener (missing/invalid fd refuses explicitly). `MessagePort` runs over
    the worker `MessageChannel` (`Port.ts` `RunPort`: Ready → InitData →
    Initialized → `RPCProtocol`; `SocketSource` refuses non-socket plans with
    `Cocoon:Transport:<Name>:NotSocket`; `InProcess` + `MessagePort` refuses
    `IncompatibleHosting`). `Stdio` runs `Stdio.ts` `RunStdio` (child process
    with 4-byte big-endian length-prefixed stdin/stdout frames and a
    `process.parentPort` MessagePort shim, logs to stderr). Unsupported rows
    stay as `Supported: false` mappings with a reason (`WASM` only among
    hosting/transport rows). `SelectVariant` resolves
    `LAND_COCOON_VARIANT`/`LAND_EXTHOST_CHILD`/route policy/`NODE_ENV`/`Bundle`.
    `Configuration/BundlePlan.ts` selects the entry/outbase/outdir through
    `BundleTarget(process.env)` and writes the define and target files with the
    `__LAND_COCOON_VARIANT__`/`__LAND_COCOON_BUILD__`/`__LAND_COCOON_HOSTING__`/
    `__LAND_COCOON_TRANSPORT__` defines plus the tier defines from
    `CocoonTierDefine`.

- **Build Pipeline.**

    `Source/prepublishOnly.sh` selects `LAND_COCOON_VARIANT` (`Main` default,
    `Child`, `Bridge`, `Hooks`, `All`) and `LAND_COCOON_BUILD` (`Source`,
    `Bundle`, `Both` default). It builds each bundle into its own outdir (so
    `All` keeps every output) and refuses hosting/transport names passed as
    content variants (exit 1). It compiles `Source/Configuration` with
    `Rest Compile`, compiles the source tree with `Rest Compile` (OXC), and
    produces the self-contained `Target/Bootstrap/Implementation/Cocoon/Main.js`
    bundle through `Rest Bundle` (Rolldown). `Configuration/BundlePlan.ts` reads
    `BundleTarget`, `ResolveDefines` from `@codeeditorland/wind`,
    `CocoonTierDefine` and the Cocoon build/hosting/transport/variant
    environment to write the bundle's define and target files.
    `Source/Smoke.mjs` builds every content variant, `node --check`s and loads
    each output, runs the route smokes against bundled `Main.js`, and writes
    `Target/receipts/Build.json`. Variant campaign routes: R33 Node headless, R3
    sidecar, R5 IPC, R30 embedded, R31 minimal, R10 worker. The route smokes use
    the fixture Rest tree `Test/Fixtures/Rest` and assert the `$activateByEvent`
    activation marker, `vanilla extension host started`, and sidecar parity
    markers: `$acceptConfigurationChanged`, `$startExtensionHost`,
    `$activateByEvent`, `$deltaExtensions` (with `LAND_EXTENSION_DELTA_FILE`)
    and InitData `commit=dev` / `version=1.118.0` / numeric `parentPid`.

- **Test Gates.**

    The suite covers protocol handlers, initialization data, handshake, sockets,
    relay, route parity, variants, boundaries, route state, observed events,
    tiles and runtime. `Test/MainContext.test.ts`, `Test/InitData.test.ts`,
    `Test/Handshake.test.ts`, `Test/Socket.test.ts`, `Test/Relay.test.ts`,
    `Test/RelayIntegration.test.ts`, `Test/RouteParity.test.ts`,
    `Test/Latency.test.ts`, `Test/Variants.test.ts`, `Test/Boundary.test.ts`,
    `Test/RouteState.test.ts`, `Test/Observed.test.ts`, `Test/Tiles.test.ts` and
    `Test/Runtime.test.ts` are the gates. They check 89 identifiers / 565 `$`
    methods against Water `Target/Protocol.json` and the generated table
    (`MAIN_CONTEXT_ROWS` 89, `MAIN_CONTEXT_METHODS` 565, `RELAY_COUNT` 565,
    `UPSTREAM_COUNT` 0; classification 6 `Native`, 559 `Relay`, 0 `Upstream`, 0
    `Discard`), 89/89 partitioned in Water `Coverage.json` (`route`: all 89/89
    observed, gap 0; 89/89 Policy rows with evidence), 89/89 rows in
    `Target/RouteState.json` (`RouteState/0.0.1`, product boundary enforced),
    observed MainThread shapes in `Target/Harness/Events.json` (89 shape
    events + 0 method events / 0 pairs / 89 shapes), 12 Cocoon tile rows (6
    `Relay`: 5 `DriveCalls` + 1 `DeltaCalls` Drive calls + 6 `Native` bootstrap
    replies), 12 `InitDataDefaults`, `Target/receipts/MainContext.json` and
    `Target/receipts/Corroboration.json` written from gate output, 0 silent;
    standard `Cocoon-Bridge`.

---

## Core Architecture Principles 🏗️

| Principle                   | Description                                                                                                                                                                | Key Components                                                       |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Host, Don't Reimplement** | The vanilla `VS Code` extension host is the runtime. Cocoon owns process supervision, initialization data and protocol plumbing, not a second API shim.                    | `Bootstrap/Implementation/Cocoon/Main.ts`                            |
| **Stock Protocol**          | Speak `RPCProtocol` / `MainContext` / `ExtHostContext` loaded from the Rest output so the hosted host sees the same wire protocol as `VS Code`.                            | `PersistentProtocol`, `RPCProtocol`, `RegisterMainHandlers`, `Drive` |
| **Data In, Not Code**       | Initialization data is synthesized JSON from `product.json` and manifests with environment overrides; no extension API is hand-written.                                    | `BuildInitData`, `ScanExtensions`, `LAND_*`                          |
| **Loopback Only**           | Extension-host IPC uses a private temp socket or named pipe; the optional `DebugServer` binds `127.0.0.1` only.                                                            | `RunParent`, `Debug/Server.ts`                                       |
| **Production Silence**      | PostHog is decommissioned; only dev-only opt-in OTLP telemetry and the opt-in `DebugServer` remain, gated by `NODE_ENV`, `Capture` and `Emit`; Rolldown removes dead code. | `Telemetry/*`, `Debug/Server.ts`, `Configuration/BundlePlan.ts`      |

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
        Init["BuildInitData - product.json + manifests"]:::cocoon
        Socket["net.Server - Unix socket / named pipe"]:::cocoon
        EH["Vanilla extension host<br/>extensionHostProcess.js (imported in-process)"]:::child
        RPC["RPCProtocol - MainContext handlers<br/>ExtHostWorkspace / Configuration / ExtensionService"]:::child
        Debug["Debug/Server.ts - 127.0.0.1:9934 (opt-in)"]:::side
        Telemetry["Telemetry - OTLP only (dev opt-in)"]:::side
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
    Debug -. introspection .-> EH
    Telemetry -. dev spans/events .-> Debug
    Defines -. build time .-> Resolve
```

**Connection paths:**

| Path                        | Protocol / Mechanism                                      | Use Case                                                                               |
| --------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Rest 🌊 → Cocoon 🦋         | `Target/Microsoft/VSCode/out` (`vs/**`, `product.json`)   | Vanilla extension host modules and protocol code                                       |
| Cocoon → extension host     | Private Unix socket / named pipe, in-process import       | Same-process vanilla extension host                                                    |
| Extension host ↔ Cocoon     | `PersistentProtocol` + `RPCProtocol`                      | `Ready` / `Initialized` handshake and extension activation                             |
| Cocoon → DebugServer client | HTTP on `127.0.0.1:9934` (`DebugServer=cocoon` or `both`) | `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes` |
| Cocoon → OTLP collector     | HTTP `POST /v1/traces` to `Pipe`                          | Dev-only opt-in span export (PostHog decommissioned)                                   |
| Wind 🍃 → Cocoon build      | `ResolveDefines` import at build time                     | Shared bundler define vocabulary                                                       |

---

## Key Components 🧩

| Component         | Path                                             | Description                                                                                                                                              |
| ----------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main Entry        | `Source/Bootstrap/Implementation/Cocoon/Main.ts` | Single-process host: resolves the Rest output, builds `InitData`, imports the vanilla extension host, speaks `RPCProtocol` and drives activation.        |
| Debug Server      | `Source/Debug/Server.ts`                         | Opt-in loopback HTTP inspection surface on `127.0.0.1:9934` with `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes`. |
| Dev Log           | `Source/Services/Dev/Log.ts`                     | `Trace`-filtered `[DEV:<TAG>]` logger mirrored from Mountain's `dev_log!`.                                                                               |
| LandFix Log       | `Source/Utility/Land/Fix/Log.ts`                 | `Mend`-controlled structured `[LandFix:<Tag>]` logger that survives console dropping.                                                                    |
| OTLP Bridge       | `Source/Telemetry/OTLPBridge.ts`                 | Dev-only opt-in `resourceSpans` export with `CaptureSpan`, `WithSpan` and `TraceIdentifier`; PostHog is decommissioned.                                  |
| Bundle Plan       | `Source/Configuration/BundlePlan.ts`             | Writes the define (`KEY=VALUE`) and target (`ENTRY`/`OUTFILE`) files from `BundleTarget`, `ResolveDefines` and `CocoonTierDefine` for `Rest Bundle`.     |
| Build Configs     | `Source/Configuration/`                          | `Route.ts`, `Variants.ts` and `BundlePlan.ts`; compiled to `Configuration/` by `Rest Compile` (OXC).                                                     |
| Prepublish Script | `Source/prepublishOnly.sh`                       | Variant build: `Rest Compile` (OXC) of `Source/Configuration` and `Source`, then the self-contained bootstrap bundle through `Rest Bundle` (Rolldown).   |
| Smoke Script      | `Source/Smoke.mjs`                               | Builds every variant, runs R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes, writes `Target/receipts/Build.json`.                                             |
| Element Card      | `Template.rs`                                    | Index-card renderer for the Element (`🦋`).                                                                                                              |

---

## Project Structure 🗺️

```text
Element/Cocoon/
├── Configuration/                  # Compiled config output (Rest Compile / OXC)
│   ├── BundlePlan.js
│   ├── Route.js
│   ├── Variants.js
│   └── Generated/                  # Water Emit output (MainContext.ts)
├── Documentation/                  # Internal GitHub docs (Architecture, DeepDive, plans)
├── Model/
│   └── Changes.md                  # Generated change projection (do not edit)
├── Source/
│   ├── Bootstrap/
│   │   └── Implementation/Cocoon/Main.ts   # Single-process extension host
│   ├── Configuration/
│   │   ├── BundlePlan.ts           # Bundle define/target plan for Rest Bundle
│   │   ├── Route.ts                # Route record and Vine policy mirror
│   │   └── Variants.ts             # Content, hosting and transport variants
│   ├── Debug/Server.ts             # Loopback DebugServer
│   ├── Services/Dev/Log.ts         # Tag-filtered dev logger
│   ├── Telemetry/OTLPBridge.ts     # Dev-only opt-in OTLP bridge (PostHog decommissioned)
│   ├── Utility/Land/Fix/Log.ts     # LandFix structured logger
│   ├── prepublishOnly.sh           # Variant build script
│   └── Smoke.mjs                    # Variant/route smoke + Build receipt
├── Test/                           # Test gates
├── Template.rs                     # Element index card
├── package.json
├── tsconfig.json
├── CHANGELOG.md
└── README.md
```

---

## In the Land Project 🔌

`Cocoon` is the `Node.js` extension host of the **Land** 🏞️ Code Editor.
**Rest** 🌊 compiles the `VS Code` tree; Cocoon hosts its vanilla extension host
in a single process and supplies the initialization data and main-thread
protocol plumbing. Cocoon hosts the VS Code (JavaScript/TypeScript) extension
host; **Grove** 🌳 is the Rust/WebAssembly extension host for native extensions:

| Role          | Language                   | Runtime                   | Isolation                            |
| ------------- | -------------------------- | ------------------------- | ------------------------------------ |
| **Cocoon** 🦋 | `TypeScript`, `JavaScript` | `Node.js`, single process | In-process host + loopback IPC       |
| **Grove** 🌳  | `Rust`                     | `Wasmtime` sandbox        | Extension host for native extensions |

### Integration 🔗

| Consumer        | How Cocoon is Used                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rest** 🌊     | Provides the compiled `VS Code` output (`Target/Microsoft/VSCode/out`, including `extensionHostProcess.js` and the protocol modules) that Cocoon hosts.               |
| **Wind** 🍃     | Supplies `ResolveDefines` and build configuration helpers imported by `Configuration/BundlePlan.ts`.                                                                  |
| **Mountain** ⛰️ | Native shell that runs Cocoon as its `Node.js` extension host; Cocoon hosts the vanilla extension host in-process and exposes `DebugServer` / telemetry when enabled. |
| **Common** 🧩   | Owns the shared build define vocabulary mirrored into Wind's `Defines.ts`.                                                                                            |
| **Grove** 🌳    | Rust/WASM extension host (native extensions).                                                                                                                         |
| **Sky** 🌌      | Workbench whose extension-facing API is provided by the hosted vanilla extension host.                                                                                |

---

## Getting Started 🚀

### Prerequisites 📦

- **Node.js** 24.22.3 or later (required by `@codeeditorland/rest`; the package
  itself declares no `engines` field)
- **pnpm** (monorepo package manager)
- A compiled `VS Code` tree from Rest, or `LAND_VSCODE_OUT` pointing at a
  directory that contains `vs/workbench/api/node/extensionHostProcess.js`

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
smoke + `Target/receipts/Build.json`). The shell scripts are
`Source/prepublishOnly.sh` (variant build) and `Source/Smoke.mjs` (smoke); after
every `build_source` the build removes declaration artifacts from the
Water-owned `Configuration/Generated` tree (`clean_generated_declarations`), and
the Boundary/Smoke gates require that directory to contain only
`MainContext.ts` + `.Water_Emit.json`: `Rest Compile` (OXC) compiles
`Source/Configuration` into `Configuration/` and `Source/**/*.ts` into
`Target/`, `Configuration/BundlePlan.ts` writes the define and target files
(`BundleTarget`, `ResolveDefines`, `CocoonTierDefine`), and finally
`Rest Bundle` (Rolldown) writes the self-contained bootstrap bundle to
`Target/Bootstrap/Implementation/Cocoon/Main.js`. `RestBinary` defaults to a
`Rest` on `PATH` or `../../Target/debug/Rest`.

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
relay, route parity, variants, boundaries, route state, observed events, tiles
and runtime.

### Runtime Environment ⚙️

| Variable                  | Purpose                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `LAND_VSCODE_OUT`         | Root of the compiled `VS Code` tree containing `vs/.../extensionHostProcess.js`        |
| `LAND_INIT_DATA_FILE`     | JSON file used as `InitData` instead of synthesizing it                                |
| `LAND_EXTENSION_DIRS`     | Comma-separated extension roots to scan (defaults to the Rest `extensions/` directory) |
| `LAND_STORAGE_HOME`       | Storage root for `globalStorage` / `workspaceStorage` (default temp directory)         |
| `LAND_LOGS_DIR`           | Log directory for the extension host (default temp directory)                          |
| `LAND_ACTIVATE_EVENT`     | Activation event passed to `$activateByEvent` (default `*`)                            |
| `LAND_SHIM_EXIT_AFTER_MS` | Auto-exit timer for smoke runs                                                         |
| `DebugServer`             | `off`, `mountain`, `cocoon` or `both`; `DebugServerPortCocoon` defaults to `9934`      |
| `Trace`                   | Tag filter for `CocoonDevLog` (`all`, `short`, or comma-separated tags)                |
| `Mend`                    | `LandFixLog` mode (`off`, `short`, `long`) or tag allowlist                            |
| `Capture`, `Emit`, `Pipe` | OTLP telemetry gates and endpoint (`.env.Land.Telemetry`)                              |

### Key Dependencies 🧩

| Package                                                                               | Purpose                                                                                 |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `@codeeditorland/rest` (0.0.1)                                                        | Compiled `VS Code` tree: `extensionHostProcess.js`, `product.json` and protocol modules |
| `@codeeditorland/wind` (0.0.1)                                                        | `ResolveDefines` and shared build configuration helpers                                 |
| `deepmerge-ts` (8.0.3)                                                                | Deep-merging configuration objects                                                      |
| `@types/node` (26.6.12)                                                               | Node.js type definitions                                                                |
| `cross-env` (10.1.0), `ulid` (3.0.2), `vitest` (5.1.2), `@vitest/coverage-v8` (5.1.2) | Development tooling                                                                     |

Runtime code uses Node built-ins only; `@codeeditorland/rest` and
`@codeeditorland/wind` are the two package dependencies.

---

## Security 🔒

Cocoon enforces security at multiple layers:

| Layer                     | Mechanism                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **In-Process Host**       | The vanilla extension host is imported into Cocoon's single process; `stdout` / `stderr` are forwarded and cleanup runs on exit or signal.                    |
| **Private IPC**           | Extension-host IPC uses a random Unix socket in `os.tmpdir()` or a `Windows` named pipe `\\.\pipe\land-exthost-<uuid>`; the socket is removed during cleanup. |
| **Loopback Debug Server** | Binds `127.0.0.1` only and starts only when `DebugServer=cocoon` or `both`; it is never enabled by default.                                                   |
| **Telemetry Gates**       | PostHog is decommissioned; OTLP is dev-only and opt-in, returning early when `NODE_ENV=production`; `Capture=false` is the master kill switch.                |
| **Process Cleanup**       | `Cleanup` destroys active sockets, closes the listener and removes the socket file on exit, `SIGINT` or `SIGTERM`.                                            |
| **Local Eval Surface**    | `/execute` evaluates JavaScript in the extension-host process; it is loopback-only and opt-in, and should be treated as a developer tool.                     |
| **No Embedded Secrets**   | Telemetry endpoints come from the environment (`Pipe`, `Emit`, `Capture`); no credentials are hardcoded.                                                      |

---

## Compatibility 🔌

Cocoon is designed to be compatible with:

| Target          | Integration                                                                            |
| --------------- | -------------------------------------------------------------------------------------- |
| **Node.js**     | 24.22.3 or later (as required by `@codeeditorland/rest`)                               |
| **Rest** 🌊     | Consumes the compiled `VS Code` tree under `Target/Microsoft/VSCode/out`               |
| **Wind** 🍃     | Imports `ResolveDefines` and build configuration helpers at build time                 |
| **Mountain** ⛰️ | Runs as the `Node.js` extension host; exposes `DebugServer` and telemetry when enabled |
| **Common** 🧩   | Shares the build define vocabulary through Wind's `Defines.ts`                         |
| **Grove** 🌳    | Rust/WASM extension host (native extensions)                                           |
| **Sky** 🌌      | Workbench whose extensions are served by the hosted vanilla extension host             |

---

## API Reference 📖

- [Documentation Index](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/README.md) 📖
- [Architecture](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/Architecture.md) -
  internal module structure, startup and data flow

- [Main Entry Point](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Bootstrap/Implementation/Cocoon/Main.ts) -
  single-process host, `InitData`, protocol handshake and activation
- [Debug Server](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Debug/Server.ts) -
  loopback HTTP inspection endpoints
- [Telemetry](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Telemetry/) -
  dev-only opt-in `OTLP` bridge (PostHog decommissioned)
- [Build Configuration](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Configuration/) -
  `Route`, `Variants` and `BundlePlan` (`CocoonTierDefine` defines for
  `Rest Bundle`)
- [Build Script](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/prepublishOnly.sh) -
  release build pipeline and bootstrap bundle
- [Element Card](https://github.com/CodeEditorLand/Cocoon/tree/Current/Template.rs) -
  index-card renderer

---

## Related Documentation 📖

- [Land Documentation](https://github.com/CodeEditorLand/Land/tree/Current/Documentation/GitHub/README.md) -
  complete documentation index
- [CHANGELOG](https://github.com/CodeEditorLand/Cocoon/tree/Current/CHANGELOG.md) -
  version history
- **Rest** 🌊 - compiled `VS Code` tree and server build pipeline -
  [GitHub](https://github.com/CodeEditorLand/Rest)
- **Wind** 🍃 - service layer and shared build defines -
  [GitHub](https://github.com/CodeEditorLand/Wind)
- **Common** 🧩 - shared abstract foundation and build define vocabulary -
  [GitHub](https://github.com/CodeEditorLand/Common)
- **Grove** 🌳 - Rust/WASM extension host for native extensions -
  [GitHub](https://github.com/CodeEditorLand/Grove)
- **Mountain** ⛰️ - native desktop shell and backend -
  [GitHub](https://github.com/CodeEditorLand/Mountain)
- **Sky** 🌌 - workbench UI layer -
  [GitHub](https://github.com/CodeEditorLand/Sky)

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

**Land** 🏞️ is proud to be an open-source endeavor. Our journey is significantly
supported by the organizations and projects that believe in the future of
open-source software.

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

**Project Maintainers**: Source Open
([Source/Open@editor.land](mailto:Source/Open@editor.land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues) |
[Security Policy](https://github.com/CodeEditorLand/Cocoon/security/policy)
