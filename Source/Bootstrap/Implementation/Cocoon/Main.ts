/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Main.ts: composition root that hosts the vanilla VS Code extension host.
 *
 * @module Bootstrap/Cocoon/Main
 *
 * ## Contract
 *
 * - Composition root only: delegates to the protocol boundaries
 *   `Protocol/Rest` (`ResolveOut`), `Protocol/InitData` (`BuildInitData`),
 *   `Protocol/Socket` (`TransportPlan`/`SocketSource`/`Listen`/`Inherited`),
 *   `Bootstrap/Cocoon/Port` (`RunPort` for the shared Ready/InitData/Initialized
 *   handshake), `Protocol/MainContext`
 *   (`NewLedger`, `Snapshot`), `Bridge/MainContext` (`RegisterBridge`),
 *   `Protocol/Drive` (`Drive`), `Protocol/Reverse` (`CreateReverse`),
 *   `Protocol/EditorFlow` (`BuildEditorFlowRoutes`, registered by
 *   `Protocol/Reverse`),
 *   `Hooks/Debug` (`Register`, `Start`), `Bootstrap/Cocoon/Hosting`
 *   (`HostingPlan`), `Bootstrap/Cocoon/Child`
 *   (`RunChild`), `Bootstrap/Cocoon/Worker` (`RunWorker`),
 *   `Bootstrap/Cocoon/Stdio` (`RunStdio`) and wires `/health`
 *   `bridge.MainContext`.
 * - `RunParent() -> Promise<void>`: listens on a named pipe/socket, imports the vanilla extension host in-process (no child spawn), runs the Ready/Initialized/RPC handshake, registers `MainContext` handlers, and drives the workspace, configuration, and extension services.
 * - Single process: the same process that owns the IPC listener sets `_VSCODE_FILE_ROOT` and imports `extensionHostProcess.js`; there is no `--child` respawn.
 * - `MUST` forward `SIGINT`/`SIGTERM` into the listener `Cleanup()` (destroy sockets, close server, remove socket file) and exit 0.
 * - `MUST` start the Cocoon Vine gRPC server (`Protocol/Server` `Start()`,
 *   `127.0.0.1:${COCOON_GRPC_PORT || 50052}`) beside the socket listener and
 *   stop it (`Stop()`) from `Cleanup()`.
 * - `HandleConnection` bridges the accepted ext-host protocol connection to the
 *   Vine gRPC server: it registers the connection as a `Protocol/Server`
 *   `ExtHostSink` (`AttachExtHost`, cleared by `DetachExtHost` on close).
 *   `SetMountainHandlers` is installed once before any transport starts.
 *   `SendMountainNotification` method
 *   `extensionHostMessage` always forwards the `{ data: number[] }` bytes to
 *   the ext-host connection (`SendToExtHost`, `VSBuffer.wrap`); frames that
 *   arrive before the ext-host RPC handshake completes are queued and flushed
 *   in order by `MarkExtHostReady` from `StartHost`. `StartHost`
 *   clears the process-wide ext-host capture in `Protocol/Relay`
 *   (`ResetRelayState`) before registering handlers, so a restarted or
 *   reconnected extension-host session starts with no decoration / URI / task
 *   provider registrations, no queued quick-input or testing events, and no
 *   pending quick-input promises from the previous session. After the RPC
 *   handshake (`StartHost` captures `RPC`/`ExtHostContext` and creates the
 *   `Protocol/Reverse` dispatcher) every other request/notification is
 *   dispatched to the vanilla extension host's `ExtHostContext` proxies
 *   (`webview.message`, `webview.dispose`, `webview.viewState`,
 *   `webview.resolveView`, `webview.deserialize`, `progress.cancel`,
 *   `configuration.changed`, `configuration.change`,
 *   `$acceptConfigurationChanged`, `$initializeConfiguration`,
 *   `$acceptWorkspaceData`, `$deltaWorkSpaceFolders`, `$deltaExtensions`,
 *   `$activateByEvent`,
 *   `tree.handleDrag`,
 *   `tree.handleDrop`, `tree.releaseDragOperation`,
 *   `scm.provideOriginalResource`, `scm.provideHistoryItems`,
 *   `scm.provideHistoryItemChanges`, `scm.provideHistoryItemRefs`,
 *   `scm.resolveHistoryItem`, `scm.resolveHistoryItemChatContext`,
 *   `scm.resolveHistoryItemChangeRangeChatContext`,
 *   `scm.resolveHistoryItemRefsCommonAncestor`,
 *   `scm.provideArtifactGroups`, `scm.provideArtifacts`, `scm.validateInput`,
 *   `debug.focusStackFrame`, the custom-editor reverse family
 *   (`ExtHostCustomEditors$createCustomDocument`,
 *   `ExtHostCustomEditors$resolveCustomEditor`,
 *   `ExtHostCustomEditors$onSave`, `ExtHostCustomEditors$onSaveAs`,
 *   `ExtHostCustomEditors$undo`, `ExtHostCustomEditors$redo`,
 *   `ExtHostCustomEditors$revert`,
 *   `ExtHostCustomEditors$resolveCustomEditorOutline`,
 *   `ExtHostCustomEditors$resolveCustomEditorInlineDiff`,
 *   `ExtHostCustomEditors$resolveCustomEditorSideBySideDiff`,
 *   `ExtHostCustomEditors$disposeCustomDocument`,
 *   `ExtHostCustomEditors$disposeEdits`,
 *   `ExtHostCustomEditors$onMoveCustomEditor`,
 *   `ExtHostCustomEditors$backup` and the legacy
 *   `ExtHostCustomEditors$onSaveCustomDocument` alias), the language-feature routes
 *   (`$provide*`, `$prepareCallHierarchy`, `$prepareTypeHierarchy`,
 *   `$prepareCallHierarchyItems`, `$prepareTypeHierarchyItems`,
 *   `$resolveRenameLocation`, `$provideFileDecoration`), the 8 two-phase
 *   resolve routes (`$resolveCodeAction`, `$resolveCodeLens`,
 *   `$resolveCompletionItem`, `$resolveDocumentLink`, `$resolveDropEdit`,
 *   `$resolveInlayHint`, `$resolvePasteEdit`, `$resolveWorkspaceSymbol`),
 *   the 13 `$release*` notifications (`$releaseCallHierarchy`,
 *   `$releaseCodeActions`, `$releaseCodeLenses`, `$releaseCompletionItems`,
 *   `$releaseDocumentLinks`, `$releaseDocumentOnDropEdits`,
 *   `$releaseDocumentSemanticTokens`, `$releaseHover`, `$releaseInlayHints`,
 *   `$releasePasteEdits`, `$releaseSignatureHelp`, `$releaseTypeHierarchy`,
 *   `$releaseWorkspaceSymbols`), the 7 inline-completion lifecycle
 *   notifications (`$handleInlineCompletionDidShow`,
 *   `$handleInlineCompletionPartialAccept`,
 *   `$handleInlineCompletionEndOfLifetime`,
 *   `$handleInlineCompletionRejection`, `$freeInlineCompletionsList`,
 *   `$handleInlineCompletionSetCurrentModelId`,
 *   `$handleInlineCompletionSetProviderOption`), the 3 workbench
 *   language-feature callbacks
 *   (`ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind`,
 *   `ExtHostLanguageFeatures$setWordDefinitions`,
 *   `ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState`, each
 *   with its bare `$<method>` alias) and the
 *   non-language-feature reverse families (`$acceptModelAdded`,
 *   `$acceptModelChanged`, `$acceptModelSaved`, `$acceptModelRemoved`,
 *   `$acceptModelLanguageChanged`, `$acceptDirtyStateChanged`,
 *   `$acceptReadonlyStateChanged`, `$acceptEncodingChanged` and their
 *   `ExtHostDocuments$*` aliases,
 *   `document.willSave`, `$acceptDidCreateFiles`, `$acceptDidDeleteFiles`,
 *   `$acceptDidRenameFiles`, `$onDidReceiveMessage`, `$acceptActiveColorTheme`,
 *   `$acceptTerminalProcessData`, `$acceptTerminalProcessExit`,
 *   `$acceptTerminalClosed`, `$acceptTerminalOpened`,
 *   `$acceptActiveTerminalChanged`, `$acceptTerminalStateChanged`,
 *   `$acceptTerminalShellIntegrationActivated`, `$acceptTerminalCwdChange`,
 *   `$acceptTerminalShellExecutionStart`,
 *   `$acceptTerminalShellExecutionEnd`, `$acceptExecutedTerminalCommand`,
 *   the extension pseudoterminal input/lifecycle routes
 *   `$acceptProcessInput`, `$acceptProcessShutdown`,
 *   `$acceptProcessRequestCwd`, `$acceptProcessRequestInitialCwd`,
 *   `$acceptProcessResize`, `$acceptProcessAckDataEvent`,
 *   `$acceptProcessRequestLatency`, `$acceptTerminalSelection`,
 *   `$acceptDefaultProfile`, `$acceptTerminalShellType`,
 *   `$acceptTerminalDimensions`, `$acceptTerminalMaximumDimensions`,
 *   `$acceptTerminalTitleChange`, `$acceptTerminalProcessId`,
 *   `$activateLink`, `$acceptTerminalInteraction`,
 *   `$initEnvironmentVariableCollections`, `$startExtensionTerminal`,
 *   `$provideLinks`, `$provideTerminalCompletions`,
 *   `$provideTerminalQuickFixes`, `$createContributedProfileTerminal`,
 *   `$shellIntegrationChange`, `$cwdChange`, `$shellExecutionStart`,
 *   `$shellExecutionEnd`, `$shellExecutionData`, `$shellEnvChange`,
 *   `$closeTerminal` and their `ExtHostTerminalService$*` /
 *   `ExtHostTerminalShellIntegration$*` aliases,
 *   `ExtHostTaskService$onWillStartTask`,
 *   `ExtHostTaskService$onDidStartTask`,
 *   `ExtHostTaskService$onDidStartTaskProcess`,
 *   `ExtHostTaskService$onDidEndTaskProcess`,
 *   `ExtHostTaskService$onDidEndTask`,
 *   `ExtHostTaskService$fetchTasks`, `ExtHostTaskService$executeTask`,
 *   `ExtHostTaskService$getTaskExecution`,
 *   `ExtHostTaskService$terminateTask`,
 *   `ExtHostTask$*` task aliases, `$onDidChangeAuthenticationSessions`,
 *   `ExtHostAuthentication$getSession`, `ExtHostAuthentication$getAccounts`,
 *   `ExtHostDebugService$acceptDebugSessionStarted`,
 *   `ExtHostDebugService$acceptDebugSessionTerminated`,
 *   `ExtHostDebugService$acceptStackFrameFocus`,
 *   `ExtHostStatusBar$ProvideStatusbarTooltip`,
 *   `ExtHostCommands$ExecuteContributedCommand`, `$treeView:*`,
 *   `$getChildren`, `$provideTreeChildren`, `ExtHostTreeView$getChildren`,
 *   `$provideTextDocumentContent`,
 *   `ExtHostDebugService$resolveDebugConfiguration`,
 *   `ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables`,
 *   `ExtHostDebugService$provideDebugConfigurations`,
 *   `ExtHostDebugService$substituteVariables`,
 *   `ExtHostDebugService$provideDebugAdapter`,
 *   `ExtHostDebugService$startDASession`,
 *   `ExtHostDebugService$stopDASession`,
 *   `ExtHostDebugService$sendDAMessage`,
 *   their legacy `ExtHostDebug$*` aliases
 *   (`$onDidStartDebugSession`/`$onDidTerminateDebugSession`,
 *   `$resolveDebugConfiguration`, `$createDebugAdapterDescriptor`,
 *   `$resolveDebugConfigurationWithSubstitutedVariables`,
 *   `$provideDebugConfigurations`, `$substituteVariables`,
 *   `$startDASession`, `$stopDASession`, `$sendDAMessage`, `$sendDAPRequest`),
 *   `$onDidChangeBreakpoints`, `ExtHostDebugService$acceptBreakpointsDelta`,
 *   `$fileWatcher:event`, `$onFileEvent`, `$acceptDiagnosticsChanged`,
 *   `$acceptMarkersChange`,
 *   `ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta`,
 *   `ExtHostEditors$acceptEditorPropertiesChanged`,
 *   `ExtHostEditors$acceptEditorPositionData`,
 *   `ExtHostEditors$acceptEditorDiffInformation`,
 *   `ExtHostEditors$acceptEditorVisibleRangesChanged`,
 *   `ExtHostEditorTabs$acceptEditorTabModel`,
 *   `ExtHostEditorTabs$acceptTabGroupUpdate`,
 *   `ExtHostEditorTabs$acceptTabOperation`,
 *   `$acceptVisibleEditorsChanged`, `$acceptTabsChanged`,
 *   `$acceptVisibleRangesChanged`, `$acceptTextEditorOptionsChanged`,
 *   `$acceptTextEditorDiffInformationChanged`,
 *   `$acceptTextEditorViewColumnChanged`,
 *   `window.didChangeTextEditorSelection`, `window.didChangeActiveTextEditor`,
 *   `$acceptEditorVisibleRangesChanged`,
 *   `ExtHostTreeView$getTreeItem`, `ExtHostTesting$runTests`,
 *   `ExtHostTesting$runControllerTests`,
 *   `ExtHostWebviewPanels$deserializeWebviewPanel`, `fs.stat`, `fs.readdir`,
 *   `fs.readFile`, `fs.writeFile`, `fs.mkdir`, `fs.delete`, `fs.rename`,
 *   `fs.copy`, `fs.watch`, `fs.unwatch`, `fs.open`, `fs.close`, `fs.read`,
 *   `fs.write`, `fs.acceptProviderInfos`); unmapped methods answer
 *   `gRPCError(NotFound/Unimplemented, "Cocoon:Reverse:UnmappedRequest/Notification:<method>")`.
 *   Before the handshake the same handlers answer `gRPCStatus.Unimplemented`
 *   (`Cocoon:Server:UnmappedRequest/Notification:<method>`) instead of
 *   hanging. Ext-host frames are relayed back to Mountain by `Protocol/Server`
 *   as `MountainService/SendCocoonNotification` `extensionHostMessage` (the
 *   `cocoon:extensionHostReply` shape).
 * - Graceful extension-host lifecycle: `StartHost` resets the
 *   `Protocol/ReverseDefaults` lifecycle cell to `Running` for each protocol
 *   session; the `$shutdown` / `extensionHost.close` / `extensionHost.reload`
 *   routes drive `Running -> ShutdownRequested|Reloading -> Deactivating ->
 *   Flushed -> Exited` (duplicate requests are idempotent). `Main.ts`'s
 *   `RegisterMainHandlers` wraps `CreateRelay()` and counts in-flight
 *   `MainThreadStorageShape` RPCs (`$setValue`,
 *   `$initializeExtensionStorage`, `$registerExtensionStorageKeysToSync`);
 *   `InstallExitGate()` replaces `process.exit` before the vanilla
 *   `extensionHostProcess.js` import so its captured `nativeExit` (called by
 *   `ExtensionHostMain.terminate` after `_deactivateAll`) first awaits
 *   `WaitForExtensionHostStorageFlush(1500)` — one event-loop tick for
 *   zero-delay memento schedulers, then all tracked storage RPCs — marks
 *   `Flushed`/`Exited` and only then exits. The debug health snapshot exposes
 *   `Lifecycle` beside `MainContext`.
 * - Refuses a missing Rest output when no candidate holds the extension-host entry (mechanism: `throw new Error` in `ResolveOut`).
 *
 * ## Limits
 *
 * - In-process hosting means an extension-host crash exits the Cocoon process; Mountain's health monitor owns restart.
 * - The exit gate only covers the in-process `CocoonInProcess` path (where
 *   `Main.ts` imports `extensionHostProcess.js`); `Stdio`/`Worker` children
 *   and the `Child` spawn keep their own termination budgets because they
 *   import `extensionHostProcess.js` from their own entry modules before this
 *   gate is installed. A storage write whose zero-delay
 *   scheduler never runs before exit, or a non-terminate exit (crash, renderer
 *   disconnect), is not flushed by the gate.
 * - `MainContext` handlers are classified by `Protocol/MainContext` and wired
 *   through `Bridge/MainContext` (`RegisterBridge`): the six bootstrap replies
 *   are native (`$getExtension` answers from the snapshot `Drive` seeds;
 *   `$getCommands` forwards through the active Relay hook to Mountain's
 *   `getCommands` and falls back to `[]` only without a Relay hook or on an
 *   unmapped Mountain route), `Relay` methods forward
 *   through `Protocol/Relay` (`CreateRelay`,
 *   loopback gRPC to Mountain's `Vine.CocoonService/ProcessMountainRequest`
 *   with the `VINE_AUTH_TOKEN` header; route policy from `Configuration/Route`)
 *   or record a no-transport reason, and `Upstream` methods record an explicit
 *   reason that resolves `undefined`.
 * - `ProcessMountainRequest` has no generic `Method` -> `RPCProtocol` mapping:
 *   only the `Protocol/Reverse` table (`webview.*`, `progress.cancel`, `tree.*`,
 *   `scm.*`, `debug.focusStackFrame`, `quickInput.*`, `decorations.provide`,
 *   `uri.handle`, `test.*`, `configuration.*`, `$acceptConfigurationChanged`,
 *   `$initializeConfiguration`, `$acceptWorkspaceData`,
 *   `$deltaWorkSpaceFolders`, `$delta*`, `$activateByEvent`, the two
 *   `ExtHostCustomEditors$*` legacy shim names, the
 *   `$shutdown` / `extensionHost.close` / `extensionHost.reload` graceful
 *   terminate routes, the vanilla `$onMessage` webview alias,
 *   `$provide*`/`$prepare*` language-feature set plus its resolve/release/inline
 *   lifecycle routes and three workbench callbacks, and the model/document,
 *   file-operation, terminal, task, debug-session, authentication, status-bar,
 *   command and tree reverse families listed above) reaches the ext-host
 *   proxies. Mountain's legacy shim methods with no vanilla ext-host method
 *   (`$acceptCommandExecuted` — this ext host has no executed-command event,
 *   `ExtHostWebviewPanels$serializeAllWebviewPanels`, Wind's
 *   Node-tier channel methods and any other method) answer explicit
 *   `Cocoon:Reverse:Unmapped*` errors. `$shutdown`, `extensionHost.close` and
 *   `extensionHost.reload` send the vanilla `MessageType.Terminate` frame
 *   through the Cocoon-side RPC protocol, so `extensionHostProcess` runs
 *   `ExtensionHostMain.terminate` (drain extension locks, deactivate every
 *   activated extension, flush storage, exit); a duplicate notification while
 *   the host is already terminating returns without a second frame, so each
 *   extension deactivates once. Mountain owns the hard-kill timeout and any
 *   relaunch after `extensionHost.reload`. The legacy
 *   event/request shims
 *   (`$fileWatcher:event`, `$acceptDiagnosticsChanged`, `$acceptMarkersChange`,
 *   `$acceptVisibleEditorsChanged`, `$acceptTabsChanged`,
 *   `$acceptVisibleRangesChanged`, `$acceptTextEditorOptionsChanged`,
 *   `$acceptTextEditorDiffInformationChanged`,
 *   `$acceptTextEditorViewColumnChanged`, `window.didChangeTextEditorSelection`,
 *   `window.didChangeActiveTextEditor`, `ExtHostTreeView$getTreeItem`,
 *   `ExtHostTesting$runTests`/`$runControllerTests`,
 *   `ExtHostWebviewPanels$deserializeWebviewPanel`) are mapped by
 *   `Protocol/Reverse` to their vanilla proxies. `$onFileEvent` accepts the
 *   vanilla `FileSystemEvents` shape (`{ session?, created, changed, deleted }`
 *   URI arrays) from the workbench, while `$fileWatcher:event` accepts both
 *   that shape and Mountain's legacy `{ handle, kind, path }` payload; both
 *   map to `ExtHostFileSystemEventService.$onFileEvent`, with per-handle
 *   ignore flags and watcher/session state owned by Mountain's
 *   `FileWatcherProvider` and the vanilla ext-host `FileSystemWatcher`. The editor/selection/
 *   active-editor/tab family is implemented by `Protocol/EditorFlow`, which
 *   keeps one full-state mirror per `ReverseState` (documents, editors keyed
 *   by id with selections/options/visible ranges/diff info, visible editors,
 *   active editor, tab groups/tabs) and enforces the DocumentOpened ->
 *   EditorAttached -> Active -> PropertiesChanged -> EditorDetached
 *   transitions for both the vanilla `ExtHost*` names and the legacy aliases.
 *   Document metadata events (`$acceptModelLanguageChanged` /
 *   `$acceptDirtyStateChanged` / `$acceptReadonlyStateChanged` /
 *   `$acceptEncodingChanged`) follow the DocumentOpen -> LanguageChanged /
 *   ReadonlyChanged / EncodingChanged / DirtyChanged -> DocumentClosed state
 *   machine: they require the document in the EditorFlow mirror, update its
 *   `LanguageID` / `IsDirty` / `IsReadonly`, and forward to the matching
 *   `ExtHostDocuments.$accept*` proxy. Mountain's `DocumentProvider` sends
 *   language changes from `SetTextDocumentLanguage`, dirty changes from save
 *   and revert, and exposes read-only/encoding/revert metadata operations.
 *   Task, webview and quick-input mirrors are kept per `ReverseState`
 *   (`State.Tasks`, `State.Webviews`, `State.QuickInput`); Relay's
 *   provider/event capture remains a process-wide fallback.
 *   `$provideTextDocumentContent`
 *   (and its vanilla `ExtHostDocumentContentProviders$provideTextDocumentContent`
 *   alias) requires the provider handle Mountain stores from
 *   `$registerTextContentProvider` and now sends from `OpenDocument`; only a
 *   legacy handle-less payload answers `Cocoon:Reverse:MissingHandle:*`.
 *   `webview.message` / `$onDidReceiveMessage` / `$onMessage` forward base64
 *   buffers as real `VSBuffer` entries inside
 *   `SerializableObjectWithBuffers` (`{ value: [] }` only for an empty list);
 *   `$provideFileDecoration` batches every URI in its arguments through
 *   `ExtHostDecorations.$provideDecorations` and returns the single unwrapped
 *   decoration for one URI or an ordered decoration array for multiple URIs.
 *   `Protocol/Server` `CancelOperation` aborts a pending Cocoon-side request
 *   with CANCELED but cannot cancel the already-issued ext-host RPC call.
 *   The debug configuration, adapter and DAP routes (vanilla
 *   `ExtHostDebugService$*` names plus their `ExtHostDebug$*` aliases) require
 *   Mountain's stored provider/factory/adapter handles (sent by
 *   `StartDebugging`/`SendCommand`/`StopDebugging`); they answer
 *   `MissingHandle` only when a sender omits them. `extensionHostMessage` and
 *   the reverse `extensionHostMessage` relay remain the only raw-frame paths.
 * - Extension pseudoterminal input/lifecycle state is per dispatcher: the
 *   reverse terminal mirror records ids from `$acceptTerminalOpened` and
 *   retires them on `$acceptTerminalClosed`/`$acceptTerminalProcessExit`, so
 *   `$acceptProcessInput`, `$acceptProcessResize`, `$acceptProcessShutdown`,
 *   `$acceptTerminalSelection`, `$acceptTerminalShellType`, `$activateLink` and
 *   the other id-targeted routes answer
 *   `Cocoon:Reverse:UnknownTerminalID:<method>` for never-opened or
 *   already-closed ids. Mountain's `TerminalProvider` keeps extension
 *   pseudoterminals in a separate registry (no native PTY) and forwards
 *   `localPty:input`/`localPty:resize`/`localPty:dispose` to
 *   `$acceptProcessInput`/`$acceptProcessResize`/`$acceptProcessShutdown` for
 *   them; native PTYs stay on the native path. `Track::Effect::
 *   CreateEffectForRequest::Terminal` injects `extHostTerminalId` into the
 *   provider's launch options, and `$acceptTerminalOpened` carries it plus the
 *   launch config; a `localPty:createProcess` follow-up for the same ext host
 *   terminal reuses the host id. The Sky bridge forwards selection, title and
 *   shell-type for extension instances and feeds output to custom-PTY
 *   instances directly.
 * - The workspace exit maps the workbench
 *   `mainThreadWorkspace.$acceptWorkspaceData(workspaceData, mode)` snapshot
 *   and Mountain's `$deltaWorkSpaceFolders` alias through one `Protocol/Reverse`
 *   accept: `ExtHostWorkspace.$acceptWorkspaceData(workspace, mode)` with
 *   normalized folder/configuration URIs, a per-dispatcher mirror
 *   (`Unloaded -> WorkspaceLoaded -> FolderAdded/FolderRemoved ->
 *   WorkspaceDataAccepted`), and a canonical folder/configuration/mode
 *   signature that acknowledges the second sender without a second ext-host
 *   call. `mode` defaults to the last accepted mode (initially 1).
 * - Hosting is selected by `HostingPlan()` (`Configuration/Variants` row):
 *   `CocoonInProcess` runs this composition root; `CocoonChild` delegates to
 *   `RunChild` (or `RunStdio` when the transport is `Stdio`); `WebWorker` runs
 *   `RunWorker` (worker_threads Worker + MessagePort, requires
 *   `Transport.Mode === "MessagePort"`, else throws
 *   `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`); `ServerChild` logs
 *   External and returns (the vanilla server owns the extension host); `None`
 *   logs and returns; `WASM`/unknown throw
 *   `Cocoon:Hosting:<Name>:Unsupported` before any socket.
 * - The hosting-specific bootstrap modules (`RunChild`, `RunWorker`,
 *   `RunStdio`) are imported only on the branch that selects them, so the
 *   in-process path never evaluates the child/worker/stdio module graphs
 *   (including the stdio frame code's generated transport-policy table).
 * - Transport is selected by `TransportPlan()`/`SocketSource()`
 *   (`Protocol/Socket`): `Pipe`/`Bridge` listen on
 *   `LAND_EXTHOST_SOCKET`/`PipePath()`; `InheritedSocket` wraps the inherited
 *   `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected socket with no
 *   listener; `MessagePort` requires WebWorker hosting (`Cocoon:Transport:
 *   MessagePort:IncompatibleHosting:CocoonInProcess` otherwise); `Stdio` runs
 *   the stdio-framed child (`RunStdio`).
 * - Initializes an empty workspace (`null`) and empty configuration scopes; `autoStart` is false.
 * - Does not sandbox the extension host: it inherits `process.env` plus `LAND_*`/`VSCODE_*` values.
 * - In-process hosting segments the extension-host log per run:
 *   `PrepareRunLog(InitData)` creates `<logsLocation>/runs/<runID>/exthost.log`
 *   with a `[land-run]` header plus `<logsLocation>/exthost-run.json`, and
 *   `InstallRunScopedExtensionHostLog` redirects the upstream `exthost` logger
 *   there with rotation disabled before `extensionHostProcess.js` is imported;
 *   earlier run directories are preserved.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry.js";

import RegisterBridge from "../../../Bridge/MainContext/Function/RegisterBridge.js";

import RegisterDebug from "../../../Hooks/Debug/Function/Register.js";

import StartDebug from "../../../Hooks/Debug/Function/Start.js";

import TelemetryLogEvent from "../../../Hooks/Telemetry/Function/LogEvent.js";

import Drive from "../../../Protocol/Drive/Function/Drive.js";

import {
	BuildInitData,
	VerifyCommit,
	VerifyPackaging,
} from "../../../Protocol/InitData.js";

import NewLedger from "../../../Protocol/MainContext/Function/NewLedger.js";

import Snapshot from "../../../Protocol/MainContext/Function/Snapshot.js";

import type Ledger from "../../../Protocol/MainContext/Interface/Ledger.js";

import { CreateRelay, ResetRelayState } from "../../../Protocol/Relay.js";

import {
	ReplyRoutingSnapshot,
	type ReplyRoute,
} from "../../../Protocol/Reply.js";

import ResolveOut from "../../../Protocol/Rest/Function/ResolveOut.js";

import {
	CreateReverse,
	type ReverseDispatcher,
} from "../../../Protocol/Reverse.js";

import {
	ExtensionHostLifecycleSnapshot,
	IsExtensionHostTerminating,
	MarkExtensionHostExited,
	MarkExtensionHostFlushed,
	ResetExtensionHostLifecycle,
	TrackExtensionHostStorageCall,
	WaitForExtensionHostStorageFlush,
} from "../../../Protocol/ReverseDefaults.js";

import {
	InstallRunScopedExtensionHostLog,
	PrepareRunLog,
} from "../../../Protocol/RunLog.js";

import {
	AttachExtHost,
	DecodeExtensionHostMessage,
	DetachExtHost,
	ExtensionHostMessageMethod,
	gRPCError,
	gRPCStatus,
	MarkExtHostReady,
	SendToExtHost,
	SetMountainHandlers,
	Start as StartServer,
	Stop as StopServer,
} from "../../../Protocol/Server.js";

import Inherited from "../../../Protocol/Socket/Function/Inherited.js";

import Listen from "../../../Protocol/Socket/Function/Listen.js";

import SocketSource from "../../../Protocol/Socket/Function/SocketSource.js";

import TransportPlan from "../../../Protocol/Socket/Function/TransportPlan.js";

import HostingPlan from "./Hosting/Function/HostingPlan.js";

import RunPort from "./Port/Function/RunPort.js";

function RegisterMainHandlers(
	RPC: any,

	MainContext: any,

	Ledger: Ledger,
): void {
	const Relay = CreateRelay();

	// Count in-flight storage RPCs so the exit gate can flush globalState /
	// workspaceState before the ext host exits.
	const TrackedRelay = (
		Surface: string,

		Method: string,

		Args: any[],

		Route?: ReplyRoute,
	): any => {
		const Result = Relay(Surface, Method, Args, Route);

		if (
			Surface === "ExtHostRPC/MainThreadStorageShape" &&
			(Method === "$setValue" ||
				Method === "$initializeExtensionStorage" ||
				Method === "$registerExtensionStorageKeysToSync")
		) {
			return TrackExtensionHostStorageCall(Result);
		}

		return Result;
	};

	RegisterBridge(
		RPC,

		MainContext,

		Ledger,

		TrackedRelay,

		(Surface, Method, Args) => TelemetryLogEvent(Surface, Method, Args),

		undefined,

		(Surface: string, Method: string, Pending: Promise<unknown>) => {
			if (
				Surface === "ExtHostRPC/MainThreadStorageShape" &&
				(Method === "$setValue" ||
					Method === "$initializeExtensionStorage" ||
					Method === "$registerExtensionStorageKeysToSync")
			) {
				return TrackExtensionHostStorageCall(Pending);
			}

			return Pending;
		},
	);
}

/** Budget for the exit gate's storage flush before the process exits. */
const StorageFlushTimeoutMs =
	ResolveOperationClass("Storage.Flush").TimeoutMilliseconds;

/**
 * Installs the graceful exit gate around `process.exit`.
 *
 * `extensionHostProcess.js` captures `process.exit.bind(process)` as its
 * `nativeExit` when it is imported, so installing this wrapper first lets the
 * ext host's terminate path finish flushing storage before the OS exit. The
 * gate is bounded by `StorageFlushTimeoutMs`; when the flush does not settle
 * the process still exits (Mountain owns the hard-kill timeout).
 */
function InstallExitGate(): void {
	const NativeExit = process.exit.bind(process);

	let Draining = false;

	process.exit = ((Code?: number): never => {
		if (Draining) {
			return undefined as never;
		}

		Draining = true;

		if (!IsExtensionHostTerminating()) {
			return NativeExit(Code as any);
		}

		void (async () => {
			try {
				if (
					await WaitForExtensionHostStorageFlush(
						StorageFlushTimeoutMs,
					)
				) {
					MarkExtensionHostFlushed();
				} else {
					console.warn(
						`[cocoon] ext-host storage flush timed out after ${StorageFlushTimeoutMs} ms before exit`,
					);
				}
			} catch (Error) {
				console.error("[cocoon] ext-host storage flush failed:", Error);
			}

			MarkExtensionHostExited();

			NativeExit(Code as any);
		})();

		return undefined as never;
	}) as typeof process.exit;
}

/**
 * Makes the ext-host start idempotent for the single ext-host session.
 *
 * Upstream's `AbstractExtHostExtensionService._startExtensionHost` throws
 * `Extension host is already started!` on a second call. Land has two
 * legitimate starters: the workbench (upstream's `ExtensionHostManager.start`
 * over the relayed message port) and Cocoon's `Drive` (standalone hosts with
 * no workbench). Whichever call arrives first opens the startup barriers; the
 * second receives the same promise instead of rejecting the renderer with an
 * unhandled rejection.
 */
async function InstallIdempotentExtensionHostStart(Out: string): Promise<void> {
	const Prototype = (
		await Load(
			Out,

			"vs/workbench/api/common/extHostExtensionService.js",
		)
	)?.AbstractExtHostExtensionService?.prototype;

	if (
		!Prototype ||
		typeof Prototype._startExtensionHost !== "function" ||
		Prototype.__landIdempotentStart
	) {
		return;
	}

	const Original = Prototype._startExtensionHost;

	Prototype._startExtensionHost = function (this: any): Promise<void> {
		if (this.__landStartPromise === undefined) {
			this.__landStartPromise = Original.call(this);
		}

		return this.__landStartPromise;
	};

	Prototype.__landIdempotentStart = true;
}

async function Load(Out: string, Relative: string): Promise<any> {
	return import(pathToFileURL(path.join(Out, Relative)).href);
}

await (async (): Promise<void> => {
	const Out = ResolveOut();

	const Hosting = HostingPlan();

	if (Hosting.Mode === "Unsupported") {
		throw new Error(`Cocoon:Hosting:${Hosting.Name}:Unsupported`);
	}

	if (Hosting.Mode === "External" || Hosting.Mode === "None") {
		console.log(`[cocoon] hosting ${Hosting.Name}: ${Hosting.Reason}`);

		return;
	}

	const InitData = BuildInitData(Out);

	VerifyCommit(InitData, Out);

	VerifyPackaging(Out);

	const Ledger = NewLedger();

	RegisterDebug({
		Health: () => ({
			Lifecycle: ExtensionHostLifecycleSnapshot(),

			MainContext: Snapshot(Ledger),

			ReplyRouting: ReplyRoutingSnapshot(),
		}),
	});

	StartDebug();

	const Transport = TransportPlan();

	let Reverse: ReverseDispatcher | undefined;

	const StartHost = (
		RPC: any,

		MainContext: any,

		ExtHostContext: any,
	): void => {
		ResetRelayState();

		ResetExtensionHostLifecycle();

		RegisterMainHandlers(RPC, MainContext, Ledger);

		try {
			Reverse = CreateReverse(RPC, ExtHostContext);
		} catch (Error) {
			console.error("[cocoon] failed to install reverse bridge:", Error);
		}

		// The vanilla ext host sent Initialized and installed its RPCProtocol;
		// flush the renderer frames queued during attach/handshake in order.
		MarkExtHostReady();

		Drive(RPC, ExtHostContext, InitData).catch((Error) => {
			console.error(
				"[cocoon] failed to drive extension host:",

				Error,
			);
		});
	};

	const WireExit = (Cleanup: () => void): void => {
		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		const ExitAfter = ReadEnvironmentText("LAND_SHIM_EXIT_AFTER_MS");

		if (ExitAfter) {
			setTimeout(() => {
				Cleanup();

				process.stdout.write("", () => process.exit(0));
			}, Number(ExitAfter));
		}
	};

	// Install the gRPC handlers before any transport starts so an early
	// `extensionHostMessage` from the renderer is queued by `SendToExtHost`
	// instead of hitting the default `UnmappedNotification` handler and being
	// dropped before the vanilla ext host attaches.
	SetMountainHandlers({
		Notification: async (Method: string, Parameters: string) => {
			if (Method === ExtensionHostMessageMethod) {
				if (!SendToExtHost(DecodeExtensionHostMessage(Parameters))) {
					throw new gRPCError(
						gRPCStatus.Unavailable,

						"Cocoon:Server:ExtHost:Unavailable",
					);
				}

				return;
			}

			const Dispatcher = Reverse;

			if (!Dispatcher) {
				throw new gRPCError(
					gRPCStatus.Unimplemented,

					`Cocoon:Server:UnmappedNotification:${Method}`,
				);
			}

			await Dispatcher.Notification(Method, Parameters);
		},

		Request: async (
			Method: string,

			Parameters: string,

			Token?: {
				readonly isCancellationRequested: boolean;

				onCancellationRequested(Listener: () => void): {
					dispose(): void;
				};
			},
		) => {
			const Dispatcher = Reverse;

			if (!Dispatcher) {
				throw new gRPCError(
					gRPCStatus.Unimplemented,

					`Cocoon:Server:UnmappedRequest:${Method}`,
				);
			}

			return Dispatcher.Request(Method, Parameters, Token);
		},
	});

	if (Hosting.Mode === "Child" && Transport.Mode !== "Stdio") {
		const { default: RunChild } = await import(
			"./Child/Function/RunChild.js"
		);

		await RunChild(Out);

		return;
	}

	if (Hosting.Mode === "Worker") {
		// The unified hosting row (`HostingVariants.WebWorker.Transports`)
		// declares the accepted transports; no second per-mode list here.
		if (!Hosting.Transports.includes(Transport.Name)) {
			throw new Error(
				`Cocoon:Hosting:WebWorker:RequiresMessagePort:${Transport.Name}`,
			);
		}

		const { default: RunWorker } = await import(
			"./Worker/Function/RunWorker.js"
		);

		WireExit(
			await RunWorker({
				InitData,

				Load,

				Out,

				Start: StartHost,
			}),
		);

		return;
	}

	if (Transport.Mode === "Stdio") {
		const { default: RunStdio } = await import(
			"./Stdio/Function/RunStdio.js"
		);

		WireExit(
			await RunStdio({
				InitData,

				Load,

				Out,

				Start: StartHost,
			}),
		);

		return;
	}

	if (Transport.Mode === "MessagePort") {
		throw new Error(
			`Cocoon:Transport:MessagePort:IncompatibleHosting:${Hosting.Name}`,
		);
	}

	const Source = SocketSource();

	const HandleConnection = async (Socket: any): Promise<void> => {
		const { PersistentProtocol, BufferedEmitter } = await Load(
			Out,

			"vs/base/parts/ipc/common/ipc.net.js",
		);

		const { NodeSocket } = await Load(
			Out,

			"vs/base/parts/ipc/node/ipc.net.js",
		);

		const { VSBuffer } = await Load(Out, "vs/base/common/buffer.js");

		const Protocol = new PersistentProtocol({
			socket: new NodeSocket(Socket, "renderer"),
		});

		Protocol.sendResume();

		const OnMessage = new BufferedEmitter();

		Protocol.onMessage((Message: any) => OnMessage.fire(Message));

		const Sink = {
			OnData: (Next: (Bytes: Uint8Array) => void): void => {
				Protocol.onMessage((Message: any) => {
					try {
						Next(Message.buffer);
					} catch (Error) {
						console.error(
							"[cocoon] ext-host sink listener failed:",

							Error,
						);
					}
				});
			},

			Send: (Bytes: Uint8Array): void => {
				Protocol.send(VSBuffer.wrap(Bytes));
			},
		};

		AttachExtHost(Sink);

		await RunPort({
			InitData,

			Load,

			Out,

			Port: {
				Close: () => {
					DetachExtHost(Sink);

					try {
						Protocol.dispose?.();
					} catch {}

					try {
						Socket.destroy();
					} catch {}
				},

				Send: (Bytes) => {
					Protocol.send(VSBuffer.wrap(Bytes));
				},

				onMessage: (Next) => {
					OnMessage.event((Message: any) => Next(Message.buffer));
				},
			},

			Start: StartHost,
		});
	};

	let Cleanup: () => void;

	let Pipe: string | undefined;

	if (Source.Mode === "Listen") {
		Pipe = Source.Pipe;

		const Listener = await Listen(Pipe);

		const ListenerCleanup = Listener.Cleanup;

		try {
			StartServer();
		} catch (Error) {
			console.error("[cocoon] failed to start gRPC server:", Error);
		}

		Cleanup = () => {
			void StopServer();

			ListenerCleanup();
		};

		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		Listener.OnConnection(HandleConnection);
	} else {
		const Socket = Inherited(Source.Fd);

		Cleanup = () => {
			try {
				Socket.destroy();
			} catch {}
		};

		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		Socket.on("error", (Error: Error) => {
			console.error("[cocoon] inherited socket error:", Error);
		});

		await HandleConnection(Socket);
	}

	const ExitAfter = ReadEnvironmentText("LAND_SHIM_EXIT_AFTER_MS");

	if (ExitAfter) {
		setTimeout(() => {
			Cleanup();

			process.stdout.write("", () => process.exit(0));
		}, Number(ExitAfter));
	}

	// Single-process host: the same process that owns the IPC listener imports
	// the vanilla extension host, which connects back to `Pipe`. No child spawn
	// and no parent/child relay.
	process.env["LAND_VSCODE_OUT"] = Out;

	if (Pipe) process.env["VSCODE_EXTHOST_IPC_HOOK"] = Pipe;

	process.env["VSCODE_PARENT_PID"] = String(process.pid);

	(globalThis as any)._VSCODE_FILE_ROOT = Out;

	// Install before importing the vanilla extension host: its `nativeExit`
	// binds to `process.exit` at module load, so the terminate path must route
	// through this gate to flush storage before exiting.
	InstallExitGate();

	// Both the workbench (upstream) and `Drive` (standalone hosts) call
	// `$startExtensionHost`. Patch the shared ext-host class before the
	// vanilla process module instantiates it so the second call awaits the
	// first start instead of rejecting with "Extension host is already
	// started!".
	try {
		await InstallIdempotentExtensionHostStart(Out);
	} catch (Error) {
		console.error(
			"[cocoon] failed to install idempotent extension host start:",

			Error,
		);
	}

	// Segment the extension host's own log per run. Upstream creates
	// `<logsLocation>/exthost.log` with a 5 MB x 6 rotating spdlog sink; the
	// shared logs root would otherwise rotate or truncate this run's header
	// and activation lines mid-run. Redirect only the exthost logger to
	// `<logsLocation>/runs/<runID>/exthost.log` with rotation disabled and
	// leave extension/output loggers on their existing shared paths.
	try {
		await InstallRunScopedExtensionHostLog(
			Out,

			PrepareRunLog(InitData),

			Load,
		);
	} catch (Error) {
		console.error(
			"[cocoon] run-scoped extension-host log unavailable; using shared log:",

			Error,
		);
	}

	await import(
		pathToFileURL(
			path.join(
				Out,

				"vs/workbench/api/node/extensionHostProcess.js",
			),
		).href
	);
})();
