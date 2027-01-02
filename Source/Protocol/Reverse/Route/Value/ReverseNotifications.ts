/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications.ts: ReverseNotifications.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications
 *
 * ## Contract
 *
 * - Router for the reverse notification table keyed by Mountain method name:
 *   every inline row is built by its category route leaf under
 *   `Route/Value/ReverseNotifications/`.
 * - Row keys, row values, and `Object.assign` merge order are preserved from
 *   the original table, including the terminal spread and the notebook
 *   `ExtHostNotebookDocuments$acceptModelChanged` aliases.
 */

import BuildEditorFlowRoutes from "../../../EditorFlow/Editor/Route/BuildEditorFlowRoutes.js";
import CommentsLfAuthCommentNotificationRoutes from "../../Comments/Comment/Route/CommentsLfAuthCommentNotificationRoutes.js";
import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";
import CustomEditorNotificationRoutes from "../../CustomEditor/Route/CustomEditorNotificationRoutes.js";
import DebugRenameNotificationRoutes from "../../Debug/Route/DebugRenameNotificationRoutes.js";
import DebugSessionActivityRoutes from "../../Debug/Route/DebugSessionActivityRoutes.js";
import DocumentMetadataRoutes from "../../Documents/Metadata/Function/DocumentMetadataRoutes.js";
import InsetNotificationRoutes from "../../Inset/Route/InsetNotificationRoutes.js";
import LanguageFeatureLifecycleNotificationRoutes from "../../Language/Route/LanguageFeatureLifecycleNotificationRoutes.js";
import LanguageSecretNotificationRoutes from "../../Language/Route/LanguageSecretNotificationRoutes.js";
import LanguageModelNotificationRoutes from "../../LanguageModel/Route/LanguageModelNotificationRoutes.js";
import LowFrequencyCallbackNotificationRoutes from "../../LowFrequency/Route/LowFrequencyCallbackNotificationRoutes.js";
import AuthMCPNotificationRoutes from "../../MCP/Auth/Route/AuthMCPNotificationRoutes.js";
import TrustMCPNotificationRoutes from "../../MCP/Trust/Route/TrustMCPNotificationRoutes.js";
import LanguageModelNotebookNotificationRoutes from "../../Notebook/LanguageModel/Route/LanguageModelNotebookNotificationRoutes.js";
import NotebookDocumentChangeRoute from "../../Notebook/Route/NotebookDocumentChangeRoute.js";
import NotebookModelChangeRoute from "../../Notebook/Route/NotebookModelChangeRoute.js";
import NotebookSerializerNotificationRoutes from "../../Notebook/Route/NotebookSerializerNotificationRoutes.js";
import PowerNotificationRoutes from "../../Power/Route/PowerNotificationRoutes.js";
import ProviderNotificationRoutes from "../../Provider/Route/ProviderNotificationRoutes.js";
import SCMNotificationRoutes from "../../SCM/Route/SCMNotificationRoutes.js";
import EmbeddingNotificationRoutes from "../../Search/Route/EmbeddingNotificationRoutes.js";
import TaskFlowNotificationRoutes from "../../TaskFlow/Route/TaskFlowNotificationRoutes.js";
import TerminalNotifications from "../../Terminal/Route/TerminalNotifications.js";
import TestingNotificationRoutes from "../../Testing/Route/TestingNotificationRoutes.js";
import WindowStateNotificationRoutes from "../../Window/Route/WindowStateNotificationRoutes.js";
import ExtHostCallbackNotificationRoutes from "../../Workbench/ExtHostCallback/Route/ExtHostCallbackNotificationRoutes.js";
import WorkbenchCallbackNotificationRoutes from "../../Workbench/Route/WorkbenchCallbackNotificationRoutes.js";
import WorkspaceAcceptanceRoutes from "../../Workspace/Route/WorkspaceAcceptanceRoutes.js";

import "../../Workbench/State/WorkbenchCallbackAliases.js";

import OnDidChangeAuthenticationSessionsRoute from "./ReverseNotifications/Authentication/Function/OnDidChangeAuthenticationSessionsRoute.js";
import AcceptConfigurationChangedRoute from "./ReverseNotifications/Configuration/Function/AcceptConfigurationChangedRoute.js";
import ConfigurationChangedRoute from "./ReverseNotifications/Configuration/Function/ConfigurationChangedRoute.js";
import ConfigurationChangeRoute from "./ReverseNotifications/Configuration/Function/ConfigurationChangeRoute.js";
import InitializeConfigurationRoute from "./ReverseNotifications/Configuration/Function/InitializeConfigurationRoute.js";
import ResolveCustomEditorRoute from "./ReverseNotifications/CustomEditor/Function/ResolveCustomEditorRoute.js";
import AcceptBreakpointsDeltaRoute from "./ReverseNotifications/Debug/Breakpoint/Function/AcceptBreakpointsDeltaRoute.js";
import OnDidChangeBreakpointsRoute from "./ReverseNotifications/Debug/Breakpoint/Function/OnDidChangeBreakpointsRoute.js";
import AcceptDebugSessionStartedRoute from "./ReverseNotifications/Debug/Function/AcceptDebugSessionStartedRoute.js";
import AcceptDebugSessionTerminatedRoute from "./ReverseNotifications/Debug/Function/AcceptDebugSessionTerminatedRoute.js";
import AcceptStackFrameFocusRoute from "./ReverseNotifications/Debug/Function/AcceptStackFrameFocusRoute.js";
import DebugOnDidStartDebugSessionRoute from "./ReverseNotifications/Debug/Function/DebugOnDidStartDebugSessionRoute.js";
import DebugOnDidTerminateDebugSessionRoute from "./ReverseNotifications/Debug/Function/DebugOnDidTerminateDebugSessionRoute.js";
import DebugSendDebugAdapterMessageRoute from "./ReverseNotifications/Debug/Function/DebugSendDebugAdapterMessageRoute.js";
import DebugServiceSendDebugAdapterMessageRoute from "./ReverseNotifications/Debug/Function/DebugServiceSendDebugAdapterMessageRoute.js";
import AcceptDiagnosticsChangedRoute from "./ReverseNotifications/Diagnostics/Function/AcceptDiagnosticsChangedRoute.js";
import AcceptMarkersChangeRoute from "./ReverseNotifications/Diagnostics/Function/AcceptMarkersChangeRoute.js";
import AcceptDidCreateFilesRoute from "./ReverseNotifications/Documents/FileOperation/Function/AcceptDidCreateFilesRoute.js";
import AcceptDidDeleteFilesRoute from "./ReverseNotifications/Documents/FileOperation/Function/AcceptDidDeleteFilesRoute.js";
import AcceptDidRenameFilesRoute from "./ReverseNotifications/Documents/FileOperation/Function/AcceptDidRenameFilesRoute.js";
import AcceptModelAddedRoute from "./ReverseNotifications/Documents/Function/AcceptModelAddedRoute.js";
import AcceptModelChangedRoute from "./ReverseNotifications/Documents/Function/AcceptModelChangedRoute.js";
import AcceptModelRemovedRoute from "./ReverseNotifications/Documents/Function/AcceptModelRemovedRoute.js";
import AcceptModelSavedRoute from "./ReverseNotifications/Documents/Function/AcceptModelSavedRoute.js";
import DocumentWillSaveRoute from "./ReverseNotifications/Documents/Function/DocumentWillSaveRoute.js";
import AcceptTabsChangedRoute from "./ReverseNotifications/Editor/Function/AcceptTabsChangedRoute.js";
import AcceptTextEditorDiffInformationChangedRoute from "./ReverseNotifications/Editor/Function/AcceptTextEditorDiffInformationChangedRoute.js";
import AcceptTextEditorOptionsChangedRoute from "./ReverseNotifications/Editor/Function/AcceptTextEditorOptionsChangedRoute.js";
import AcceptTextEditorViewColumnChangedRoute from "./ReverseNotifications/Editor/Function/AcceptTextEditorViewColumnChangedRoute.js";
import AcceptVisibleEditorsChangedRoute from "./ReverseNotifications/Editor/Function/AcceptVisibleEditorsChangedRoute.js";
import AcceptVisibleRangesChangedRoute from "./ReverseNotifications/Editor/Function/AcceptVisibleRangesChangedRoute.js";
import WindowDidChangeActiveTextEditorRoute from "./ReverseNotifications/Editor/Function/WindowDidChangeActiveTextEditorRoute.js";
import WindowDidChangeTextEditorSelectionRoute from "./ReverseNotifications/Editor/Function/WindowDidChangeTextEditorSelectionRoute.js";
import FileWatcherEventRoute from "./ReverseNotifications/FileSystem/Event/Function/FileWatcherEventRoute.js";
import OnFileEventRoute from "./ReverseNotifications/FileSystem/Event/Function/OnFileEventRoute.js";
import ProgressCancelRoute from "./ReverseNotifications/Progress/Function/ProgressCancelRoute.js";
import QuickInputOnDidAcceptRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidAcceptRoute.js";
import QuickInputOnDidChangeActiveRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeActiveRoute.js";
import QuickInputOnDidChangeSelectionRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeSelectionRoute.js";
import QuickInputOnDidChangeValueRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeValueRoute.js";
import QuickInputOnDidHideRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidHideRoute.js";
import QuickInputOnDidTriggerButtonRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerButtonRoute.js";
import QuickInputOnDidTriggerItemButtonRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerItemButtonRoute.js";
import QuickInputOnItemSelectedRoute from "./ReverseNotifications/QuickInput/Function/QuickInputOnItemSelectedRoute.js";
import OnDidEndTaskProcessRoute from "./ReverseNotifications/Task/Function/OnDidEndTaskProcessRoute.js";
import OnDidEndTaskRoute from "./ReverseNotifications/Task/Function/OnDidEndTaskRoute.js";
import OnDidStartTaskProcessRoute from "./ReverseNotifications/Task/Function/OnDidStartTaskProcessRoute.js";
import OnDidStartTaskRoute from "./ReverseNotifications/Task/Function/OnDidStartTaskRoute.js";
import AcceptActiveTerminalChangedRoute from "./ReverseNotifications/Terminal/Function/AcceptActiveTerminalChangedRoute.js";
import AcceptExecutedTerminalCommandRoute from "./ReverseNotifications/Terminal/Function/AcceptExecutedTerminalCommandRoute.js";
import AcceptTerminalClosedRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalClosedRoute.js";
import AcceptTerminalCWDChangeRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalCWDChangeRoute.js";
import AcceptTerminalOpenedRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalOpenedRoute.js";
import AcceptTerminalProcessDataRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalProcessDataRoute.js";
import AcceptTerminalProcessExitRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalProcessExitRoute.js";
import AcceptTerminalShellExecutionEndRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionEndRoute.js";
import AcceptTerminalShellExecutionStartRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionStartRoute.js";
import AcceptTerminalShellIntegrationActivatedRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalShellIntegrationActivatedRoute.js";
import AcceptTerminalStateChangedRoute from "./ReverseNotifications/Terminal/Function/AcceptTerminalStateChangedRoute.js";
import AcceptActiveColorThemeRoute from "./ReverseNotifications/Theme/Function/AcceptActiveColorThemeRoute.js";
import TreeReleaseDragOperationRoute from "./ReverseNotifications/Tree/Function/TreeReleaseDragOperationRoute.js";
import TreeViewCollapseElementRoute from "./ReverseNotifications/Tree/Function/TreeViewCollapseElementRoute.js";
import TreeViewExpandElementRoute from "./ReverseNotifications/Tree/Function/TreeViewExpandElementRoute.js";
import TreeViewSelectionChangedRoute from "./ReverseNotifications/Tree/Function/TreeViewSelectionChangedRoute.js";
import TreeViewVisibilityChangedRoute from "./ReverseNotifications/Tree/Function/TreeViewVisibilityChangedRoute.js";
import OpenExternalURLRoute from "./ReverseNotifications/URIOpener/Function/OpenExternalURLRoute.js";
import OnDidReceiveMessageRoute from "./ReverseNotifications/Webview/Function/OnDidReceiveMessageRoute.js";
import OnMessageRoute from "./ReverseNotifications/Webview/Function/OnMessageRoute.js";
import WebviewDisposeRoute from "./ReverseNotifications/Webview/Function/WebviewDisposeRoute.js";
import WebviewMessageRoute from "./ReverseNotifications/Webview/Function/WebviewMessageRoute.js";
import WebviewViewStateRoute from "./ReverseNotifications/Webview/Function/WebviewViewStateRoute.js";
import DeltaWorkspaceFoldersRoute from "./ReverseNotifications/Workspace/Function/DeltaWorkspaceFoldersRoute.js";
import ExtensionHostCloseRoute from "./ReverseNotifications/Workspace/Lifecycle/Function/ExtensionHostCloseRoute.js";
import ExtensionHostReloadRoute from "./ReverseNotifications/Workspace/Lifecycle/Function/ExtensionHostReloadRoute.js";
import ShutdownRoute from "./ReverseNotifications/Workspace/Lifecycle/Function/ShutdownRoute.js";

/** Reverse notification table keyed by Mountain method name. */

const ReverseNotifications: Readonly<Record<string, ReverseRoute>> = {
	$deltaWorkSpaceFolders: DeltaWorkspaceFoldersRoute(),

	"configuration.change": ConfigurationChangeRoute(),

	"configuration.changed": ConfigurationChangedRoute(),

	// =====================================================================
	// Configuration aliases: vanilla workbench ExtHostConfiguration
	// notification names. Mountain's legacy `configuration.changed` /
	// `configuration.change` routes remain above; these accept the vanilla
	// `$acceptConfigurationChanged` / `$initializeConfiguration` spellings and
	// share the same duplicate-suppressing state machine.
	// =====================================================================

	$acceptConfigurationChanged: AcceptConfigurationChangedRoute(),

	$initializeConfiguration: InitializeConfigurationRoute(),

	"progress.cancel": ProgressCancelRoute(),

	"webview.dispose": WebviewDisposeRoute(),

	"webview.message": WebviewMessageRoute(),

	"webview.viewState": WebviewViewStateRoute(),

	"tree.releaseDragOperation": TreeReleaseDragOperationRoute(),

	ExtHostCustomEditors$resolveCustomEditor: ResolveCustomEditorRoute(),

	"quickInput.onDidAccept": QuickInputOnDidAcceptRoute(),

	"quickInput.onDidChangeValue": QuickInputOnDidChangeValueRoute(),

	"quickInput.onDidHide": QuickInputOnDidHideRoute(),

	"quickInput.onDidTriggerButton": QuickInputOnDidTriggerButtonRoute(),

	"quickInput.onDidChangeActive": QuickInputOnDidChangeActiveRoute(),

	"quickInput.onDidChangeSelection": QuickInputOnDidChangeSelectionRoute(),

	"quickInput.onDidTriggerItemButton":
		QuickInputOnDidTriggerItemButtonRoute(),

	"quickInput.onItemSelected": QuickInputOnItemSelectedRoute(),

	// =====================================================================
	// Mountain model / file / document / terminal / task / debug / auth
	// reverse notifications (non-language-feature families).
	// =====================================================================

	$acceptModelAdded: AcceptModelAddedRoute(),

	$acceptModelChanged: AcceptModelChangedRoute(),

	$acceptModelSaved: AcceptModelSavedRoute(),

	$acceptModelRemoved: AcceptModelRemovedRoute(),

	"document.willSave": DocumentWillSaveRoute(),

	$acceptDidCreateFiles: AcceptDidCreateFilesRoute(),

	$acceptDidDeleteFiles: AcceptDidDeleteFilesRoute(),

	$acceptDidRenameFiles: AcceptDidRenameFilesRoute(),

	$onDidReceiveMessage: OnDidReceiveMessageRoute(),

	$acceptActiveColorTheme: AcceptActiveColorThemeRoute(),

	$acceptTerminalProcessData: AcceptTerminalProcessDataRoute(),

	$acceptTerminalProcessExit: AcceptTerminalProcessExitRoute(),

	$acceptTerminalClosed: AcceptTerminalClosedRoute(),

	$acceptTerminalOpened: AcceptTerminalOpenedRoute(),

	$acceptActiveTerminalChanged: AcceptActiveTerminalChangedRoute(),

	$acceptTerminalStateChanged: AcceptTerminalStateChangedRoute(),

	$acceptTerminalShellIntegrationActivated:
		AcceptTerminalShellIntegrationActivatedRoute(),

	$acceptTerminalCwdChange: AcceptTerminalCWDChangeRoute(),

	$acceptTerminalShellExecutionStart:
		AcceptTerminalShellExecutionStartRoute(),

	$acceptTerminalShellExecutionEnd: AcceptTerminalShellExecutionEndRoute(),

	$acceptExecutedTerminalCommand: AcceptExecutedTerminalCommandRoute(),

	ExtHostTaskService$onDidStartTask: OnDidStartTaskRoute(),

	ExtHostTaskService$onDidStartTaskProcess: OnDidStartTaskProcessRoute(),

	ExtHostTaskService$onDidEndTaskProcess: OnDidEndTaskProcessRoute(),

	ExtHostTaskService$onDidEndTask: OnDidEndTaskRoute(),

	$onDidChangeAuthenticationSessions:
		OnDidChangeAuthenticationSessionsRoute(),

	ExtHostDebug$onDidStartDebugSession: DebugOnDidStartDebugSessionRoute(),

	ExtHostDebug$onDidTerminateDebugSession:
		DebugOnDidTerminateDebugSessionRoute(),

	"$treeView:selectionChanged": TreeViewSelectionChangedRoute(),

	"$treeView:collapseElement": TreeViewCollapseElementRoute(),

	"$treeView:expandElement": TreeViewExpandElementRoute(),

	"$treeView:visibilityChanged": TreeViewVisibilityChangedRoute(),

	// =====================================================================
	// Legacy Mountain event shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): file-watcher events, diagnostics mirror,
	// editor properties/position/diff, tab model and active/selection pushes.
	// Mountain's legacy method names and payloads are adapted here so the
	// ext host sees vanilla `$` method signatures.
	// =====================================================================

	"$fileWatcher:event": FileWatcherEventRoute(),

	$acceptDiagnosticsChanged: AcceptDiagnosticsChangedRoute(),

	// =====================================================================
	// Diagnostics: vanilla `$acceptMarkersChange` alias.
	// State machine (Mountain-owned): OwnerMarkersSet -> MarkersChanged ->
	// MarkersCleared. Invariants: each changed URI is forwarded once with its
	// exact full marker DTOs (an empty array on clear), so the ext-host
	// mirror's `getDiagnostics(uri)` matches the markers sent and
	// `onDidChangeDiagnostics` fires once per changed URI.
	// Vanilla workbench/ext-host senders pass `[[uriComponents, markers], ...]`
	// directly (also accepted as `{ data: [...] }` or `{ entries: [...] }`);
	// the legacy `$acceptDiagnosticsChanged` route above keeps accepting
	// Mountain's `{ owner, uris, entries }` payload. Both routes share
	// `DiagnosticsMarkerDataOf`, which normalizes URI components, preserves
	// full marker DTOs, and emits one deduplicated pair per changed URI.
	// =====================================================================

	$acceptMarkersChange: AcceptMarkersChangeRoute(),

	$acceptVisibleEditorsChanged: AcceptVisibleEditorsChangedRoute(),

	$acceptTabsChanged: AcceptTabsChangedRoute(),

	$acceptVisibleRangesChanged: AcceptVisibleRangesChangedRoute(),

	$acceptTextEditorOptionsChanged: AcceptTextEditorOptionsChangedRoute(),

	$acceptTextEditorDiffInformationChanged:
		AcceptTextEditorDiffInformationChangedRoute(),

	$acceptTextEditorViewColumnChanged:
		AcceptTextEditorViewColumnChangedRoute(),

	"window.didChangeTextEditorSelection":
		WindowDidChangeTextEditorSelectionRoute(),

	"window.didChangeActiveTextEditor": WindowDidChangeActiveTextEditorRoute(),

	ExtHostDebug$sendDAMessage: DebugSendDebugAdapterMessageRoute(),

	// =====================================================================
	// Vanilla ExtHostDebugService notification names (debug flow).
	// The workbench-originated `ExtHostDebugService$*` names are primary;
	// Mountain's legacy `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	ExtHostDebugService$acceptDebugSessionStarted:
		AcceptDebugSessionStartedRoute(),

	ExtHostDebugService$acceptDebugSessionTerminated:
		AcceptDebugSessionTerminatedRoute(),

	ExtHostDebugService$sendDAMessage:
		DebugServiceSendDebugAdapterMessageRoute(),

	ExtHostDebugService$acceptStackFrameFocus: AcceptStackFrameFocusRoute(),

	// =====================================================================
	// Vanilla workbench file-event route: accepts the
	// ext-host `$onFileEvent` method name directly. Mountain's legacy
	// `$fileWatcher:event` route remains the alias for the same normalizer.
	// =====================================================================

	$onFileEvent: OnFileEventRoute(),

	...TerminalNotifications(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TaskFlowNotificationRoutes(),
);

// =========================================================================
// Editor / selection / active-editor / tab event flow
//
// `Protocol/EditorFlow.ts` owns the full state machine (documents, editors
// keyed by id, visible editors, active editor, tab groups/tabs) and the
// argument converters. The routes below register the vanilla workbench names
// (`ExtHost*$<method>`) and replace the earlier legacy Mountain shims with the
// same full-state handlers, so both spellings share one state and one
// invariant set. `$acceptModelAdded` / `$acceptModelRemoved` remain the
// document lifecycle entry points; the legacy keys stay present for the
// dispatcher and the key-list tests.
// =========================================================================

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	BuildEditorFlowRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$onMessage: OnMessageRoute(),
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$onDidChangeBreakpoints: OnDidChangeBreakpointsRoute(),

		ExtHostDebugService$acceptBreakpointsDelta:
			AcceptBreakpointsDeltaRoute(),
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DebugSessionActivityRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DocumentMetadataRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	CustomEditorNotificationRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WorkspaceAcceptanceRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$shutdown: ShutdownRoute(),

		"extensionHost.close": ExtensionHostCloseRoute(),

		"extensionHost.reload": ExtensionHostReloadRoute(),
	},
);

// =========================================================================
// Webview binary messages and state round-trip.
//
// End-to-end wire contract for the Sky bridge <-> Mountain <-> Cocoon path:
//
//   ExtHostWebview.postMessage(message)
//     -> Relay.EncodeWebviewPostMessage([handle, jsonMessage, ...VSBuffer])
//     -> gRPC webview.postMessage { handle, message, buffers: [base64] }
//     -> Mountain Track/Effect/.../Webview.rs emits sky://webview/post-message
//     -> Sky InstallWebView decodes `buffers`, revives
//        `$$vscode_array_buffer_reference$$` placeholders and calls
//        IOverlayWebview.postMessage(message, ArrayBuffers)
//
//   IOverlayWebview.onMessage({ message, transfer })
//     -> Sky InstallWebView serializes ArrayBuffers/typed arrays into
//        placeholders + base64 `buffers`
//     -> cocoon:notify webview.message { handle, message, buffers }
//     -> Mountain Cocoon::Notify -> Cocoon Reverse `webview.message`
//     -> DeliverWebviewMessage -> ExtHostWebviews.$onMessage(
//          handle, jsonMessage, { value: [VSBuffer...] })
//
// State machine: WebviewCreated -> MessagePosted(buffers) -> MessageReceived
//   -> StateSaved (webview.state persisted by the workbench serializer) ->
//   PanelDeserialized (Sky `webview.deserialize` initData.state ->
//   ExtHostWebviewPanels.$deserializeWebviewPanel ->
//   WebviewPanelSerializer.deserializeWebviewPanel(panel, state)).
//
// Invariants:
// - Binary bytes round-trip exactly (base64 -> ArrayBuffer/VSBuffer copies).
// - Empty buffer lists stay `[]`/`{ value: [] }`; empty buffers stay zero-byte
//   buffers (no placeholder buffer is ever synthesized).
// - Panel state survives `$deserializeWebviewPanel` as `initData.state`.
// - A JSON-string message without buffers keeps the plain JSON.parse fast path.
// =========================================================================

// =========================================================================
// Reverse-audit residuals.
//
// `url:openExternal` was previously allowlisted as a Wind Node-tier channel
// that never reached the ext host. Mountain's `NativeHost/OpenExternal` does
// send it to `cocoon-main` with `{ openerId, uri }` when an extension
// registered an external URI opener; map it to the vanilla
// `ExtHostUriOpeners.$openUri(openerId, { resolvedUri, sourceUri }, token)`
// so `vscode.window.registerExternalUriOpener` handlers actually fire.
//
// `$provideInlineEdits` / `$provideMappedEdits` are retired and no longer
// sent by Mountain: `Environment/LanguageFeatureProvider` refuses both
// provider kinds with `NotImplemented` (the compiled ext host has no such
// methods; mapped edits use `ExtHostCodeMapper.$mapCode`). Neither method is
// a reverse table key or an audit allowlist entry; the allowlist entries were
// dropped when the test tables were synced.
//
// Dynamic passthrough limits: generic `cocoon:notify` / `cocoon:request`,
// `ProxyCocoon`, `Vine::Client::SendNotification`/`SendRequest`,
// `InvokeProvider`, and `DispatchMatch` forward caller-supplied method names;
// the static audit allowlists those files and only extracts literal call sites,
// so a new dynamically-named method can still reach an unmapped route and
// answer `Cocoon:Reverse:Unmapped*` at runtime.
//
// Custom-editor Sky calls no longer bypass Mountain state: Sky's reviver and
// its `ICustomEditorModel` call Mountain's `webview.customEditor.*` effects
// (`DispatchFrontendCommand`), which update `CustomEditorProvider` and proxy
// to the existing `ExtHostCustomEditors$createCustomDocument`,
// `$resolveCustomEditor`, `$disposeCustomDocument`, `$onSave`, `$onSaveAs`,
// `$undo`, `$redo`, `$revert` and `$disposeEdits` routes below. The ext-host
// `$onDidEdit`/`$onContentChange` relays still carry no text, so the
// `sky://editor/apply-text-edits` metadata (phase/editID/label/dirty) is what
// Sky's model consumes.
// =========================================================================

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		"url:openExternal": OpenExternalURLRoute(),
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	ProviderNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageSecretNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	ExtHostCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageModelNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageFeatureLifecycleNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TrustMCPNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageModelNotebookNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	AuthMCPNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TestingNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	PowerNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LowFrequencyCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	SCMNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthCommentNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DebugRenameNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WorkbenchCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	EmbeddingNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	NotebookSerializerNotificationRoutes,
);

// Bare `$acceptEditorViewColumns` alias for the existing prefixed notebook
// editor route; the prefixed route body is reused.

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$acceptEditorViewColumns:
			ReverseNotifications[
				"ExtHostNotebookEditors$acceptEditorViewColumns"
			],
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WindowStateNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	InsetNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		ExtHostNotebookDocuments$acceptModelChanged:
			NotebookDocumentChangeRoute,
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		ExtHostNotebookDocuments$acceptModelChanged: NotebookModelChangeRoute,
	},
);

export default ReverseNotifications;
