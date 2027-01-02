/**
 * # Cocoon/Test/Reverse.test.ts: Mountain/Sky reverse bridge gate.
 *
 * @module Test/Reverse
 *
 * ## Contract
 *
 * - `routes Sky methods to the vanilla ExtHostContext proxies`: the tables
 *   contain `$deltaWorkSpaceFolders`, `configuration.change`,
 *   `configuration.changed`, `webview.message`, `webview.dispose`,
 *   `webview.viewState`, `progress.cancel`, `tree.releaseDragOperation`,
 *   `url:openExternal`, `ExtHostCustomEditors$resolveCustomEditor`
 *   (notifications) and
 *   `$activateByEvent`, `$deltaExtensions`, `webview.resolveView`,
 *   `webview.deserialize`, `tree.handleDrag`, `tree.handleDrop`,
 *   `scm.provideOriginalResource`, `scm.provideHistoryItems`,
 *   `scm.provideArtifactGroups`, `scm.provideArtifacts`, `scm.validateInput`,
 *   `ExtHostCustomEditors$onSaveCustomDocument`, `debug.focusStackFrame`
 *   (requests) plus the language-feature `$provide*`/`$prepare*`/
 *   `$resolveRenameLocation` request routes and the quickInput/test/
 *   decoration/URI routes,
 *   with the verified shape/method pairs:
 *   `ExtHostWebviews.$onMessage`,
 *   `ExtHostWebviewPanels.$onDidDisposeWebviewPanel` /
 *   `ExtHostWebviewViews.$disposeWebviewView`,
 *   `ExtHostWebviewPanels.$onDidChangeWebviewPanelViewStates` /
 *   `ExtHostWebviewViews.$onDidChangeWebviewViewVisibility`,
 *   `ExtHostWebviewViews.$resolveWebviewView`,
 *   `ExtHostProgress.$acceptProgressCanceled`,
 *   `ExtHostConfiguration.$acceptConfigurationChanged`,
 *   `ExtHostWorkspace.$acceptWorkspaceData`,
 *   `ExtHostExtensionService.$activateByEvent`,
 *   `ExtHostExtensionService.$deltaExtensions`,
 *   `ExtHostTreeViews.$handleDrag` / `$handleDrop` / `$releaseDragOperation`,
 *   `ExtHostSCM.$provideOriginalResource` / `$provideHistoryItems` /
 *   `$provideArtifactGroups` / `$provideArtifacts` / `$validateInput`,
 *   `ExtHostWebviewPanels.$deserializeWebviewPanel`,
 *   `ExtHostCustomEditors.$onSave` / `$resolveCustomEditor`,
 *   `ExtHostDebugService.$acceptStackFrameFocus`, and the language-feature
 *   routes `ExtHostLanguageFeatures.$provide*` / `$prepare*` /
 *   `$resolveRenameLocation` plus
 *   `ExtHostDecorations.$provideDecorations`.
 * - `language-feature routes rebuild Mountain's argument arrays`: hover
 *   forwards an optional `Args[3]` context (`undefined` when absent) and a
 *   trailing cancellation stub, tagged
 *   `{ external, $mid: 1 }` URIs become URI components, `{ line, character }`
 *   and `{ Character, Line }` positions become `{ lineNumber, column }`,
 *   `$prepareCallHierarchy` / `$prepareTypeHierarchy` and their `*Items`
 *   aliases reach `$prepareCallHierarchy` / `$prepareTypeHierarchy`, missing
 *   contexts become
 *   `{}` and `$provideFileDecoration` batches one decoration request and
 *   unwraps the reply tuple. Semantic-token routes forward an optional
 *   `Args[2]` previous result id (number, numeric string or DTO field, else
 *   `0`) and decode VSBuffer replies to `{ id, type: "full", data }`;
 *   non-array payloads and missing handles/URIs
 *   are explicit `InvalidArguments` / `MissingHandle` / `MissingURI` errors.
 * - `language-feature and SCM history routes reach their proxies`:
 *   `$prepareDocumentPaste`, `$provideColorPresentations` and
 *   `$provideDocumentRangesFormattingEdits` rebuild Mountain's argument
 *   arrays, and the six `scm.*` history wires plus their `ExtHostSCM$*`
 *   aliases call the matching `ExtHostSCM` methods.
 * - `language-registry, language-model and callback routes reach their ExtHostContext proxies`: language ids and
 *   syntax-highlighting theme changes reach `ExtHostLanguages`, secret changes
 *   reach `ExtHostSecretState`, will-file-operation participants reach
 *   `ExtHostFileSystemEventService`, resolve/release/inline lifecycle routes
 *   reach `ExtHostLanguageFeatures`, model/access/tool notifications reach
 *   `ExtHostChatProvider` / `ExtHostLanguageModelTools`, workspace trust and
 *   MCP routes reach `ExtHostWorkspace` / `ExtHostMcp`, debug-visualizer and
 *   edit-session routes reach `ExtHostDebugService` / `ExtHostWorkspace`, and
 *   storage/telemetry/tunnel/browser callbacks reach their proxies; missing
 *   language ids, secret identities, file-operation kinds and storage keys
 *   answer the route-specific `Missing*` errors.
 * - `language-feature prepare/resolve/release/inline lifecycle routes cover
 *   every sender`: `$provideStructuralDiff` wraps its context to
 *   `{ changes }`, `$resolveRenameLocation` rebuilds the URI and position, the
 *   remaining 5 `$resolve*` requests, 9 `$release*` notifications and 5
 *   inline-completion notifications forward their arguments to
 *   `ExtHostLanguageFeatures`.
 * - `authentication, MCP, notebook and LM buffer routes reach their proxies`:
 *   dynamic auth-provider and MCP transport routes reach `ExtHostAuthentication`
 *   / `ExtHostMcp`; notebook serializer/status-bar/delta routes reach
 *   `ExtHostNotebook`; chat start/response-part routes revive `data` buffers;
 *   language-feature paste/drop routes accept both positional shapes and the
 *   hierarchy/semantic-token/lifecycle routes forward their arguments;
 *   terminal provider completion, quick-fix and contributed-profile callbacks
 *   reach `ExtHostTerminalService`.
 * - `non-language-feature reverse families reach their ExtHostContext proxies`:
 *   model/document notifications reach `ExtHostDocumentsAndEditors` /
 *   `ExtHostDocuments` (full-content `$acceptModelChanged` becomes a
 *   full-document change), `document.willSave` reaches
 *   `ExtHostDocumentSaveParticipant`, file operations reach
 *   `ExtHostFileSystemEventService.$onDidRunFileOperation`, terminal
 *   notifications reach `ExtHostTerminalService` /
 *   `ExtHostTerminalShellIntegration`, task notifications reach `ExtHostTask`,
 *   debug-session notifications reach `ExtHostDebugService`, authentication
 *   reaches `ExtHostAuthentication`, tree interaction and child requests reach
 *   `ExtHostTreeViews`, and `ExtHostStatusBar` / `ExtHostCommands` /
 *   `ExtHostDocumentContentProviders` / `ExtHostFileSystem` requests reach
 *   their proxies. `fs.readFile` replies `{ buffer: base64 }` and
 *   `fs.writeFile` wraps decoded base64 bytes; `$provideTextDocumentContent`
 *   and the two `ExtHostDebug$*` requests reject the current Mountain payloads
 *   with `MissingHandle`.
 * - `configuration.changed applies the normalized configuration and change`:
 *   the payload `{ configuration, change }` reaches
 *   `ExtHostConfiguration.$acceptConfigurationChanged(data, change)` with all
 *   six vanilla scopes and the nested contents intact; a payload without its
 *   own snapshot is `Cocoon:Reverse:MissingConfiguration:configuration.changed`
 *   even after an earlier snapshot was cached (never silently re-applied).
 * - `configuration.change applies full payloads and acknowledges keys-only`:
 *   legacy keys-only notifications make no ext-host call; a full configuration
 *   payload is applied like `configuration.changed`.
 * - `$deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData`:
 *   the full `workspace` payload is normalized (folder and configuration URIs
 *   become component records) and sent with mode `1`; a workspace-less delta is
 *   applied to the cached workspace (removals, additions, re-indexing), and
 *   `workspace: null` sends `null`.
 * - `$deltaExtensions builds a vanilla delta and calls ExtHostExtensionService`:
 *   Mountain's `{ toAdd, toRemove }` payload is normalized into
 *   `{ addActivationEvents, myToAdd, myToRemove, toAdd, toRemove, versionId }`
 *   with identifier `_lower` values, URI component locations and synthesized
 *   activation-event entries.
 * - `$activateByEvent calls ExtHostExtensionService.$activateByEvent`:
 *   `{ activationEvent }` reaches `(event, kind)` with kind `0` by default and
 *   an explicit `activationKind` forwarded; a missing event is
 *   `Cocoon:Reverse:MissingActivationEvent:$activateByEvent`.
 * - `webview.message serializes the message and calls ExtHostWebviews.$onMessage`:
 *   panel and view payloads both reach `$onMessage(handle, JSON, { value: [] })`.
 * - `webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView`:
 *   arguments are `(handle, viewId, title, state, cancellationStub)`, the stub
 *   satisfies the vanilla `isCancellationToken` shape, and the request result
 *   is the JSON text `"null"`.
 * - `webview.viewState`: panel payloads become
 *   `{ [handle]: { active, visible, position } }` with 1-based `viewColumn`
 *   converted to 0-based `position`; view payloads wait for
 *   `webview.resolveView` and are applied afterwards.
 * - `webview.dispose`: panel payloads call `$onDidDisposeWebviewPanel`; view
 *   payloads call `$disposeWebviewView` after resolution (or are remembered
 *   until resolution).
 * - `progress.cancel`: stringified numeric handles from Sky are coerced back
 *   to numbers before `$acceptProgressCanceled`.
 * - `tree.handleDrag`/`tree.handleDrop`/`tree.releaseDragOperation` call
 *   `ExtHostTreeViews` with the drag payload and a cancellation stub; the
 *   drop's optional trailing arguments are forwarded unchanged.
 * - `scm.*` routes call `ExtHostSCM` with the handle, normalized URI/options/
 *   group/value and a cancellation stub; `scm.validateInput` returns the
 *   ext host's `[message, type]` result unchanged.
 * - `webview.deserialize` calls
 *   `ExtHostWebviewPanels.$deserializeWebviewPanel(handle, viewType, initData, position)`.
 * - `ExtHostCustomEditors$onSaveCustomDocument` normalizes Mountain's
 *   identifier payload to `$onSave(resourceComponents, viewType, stub)`, and
 *   `ExtHostCustomEditors$resolveCustomEditor` reorders Mountain's
 *   `[resource, viewType, handle]` payload and synthesizes minimal init data.
 * - `debug.focusStackFrame` maps `{ focus }` to `$acceptStackFrameFocus`;
 *   `{ focus: null }` clears the active stack item and an invalid DTO is
 *   `Cocoon:Reverse:InvalidFocus:debug.focusStackFrame`.
 * - `unknown methods, invalid JSON and missing handles are explicit errors`:
 *   unmapped request/notification names answer
 *   `Cocoon:Reverse:UnmappedRequest/Notification:<method>`, bad JSON answers
 *   `Cocoon:Reverse:InvalidJSON:<method>`, missing handles answer
 *   `Cocoon:Reverse:MissingHandle:<method>`, and ext-host failures are wrapped
 *   as `Cocoon:Reverse:Failed:<method>:<detail>`. Route-specific validation
 *   errors use `MissingOperationUUID`, `MissingURI`, `MissingResource`,
 *   `MissingViewType`, `InvalidRequestID` and `InvalidFocus` with the method
 *   suffix.
 * - `workbench callback families are present in both tables`: the notification table
 *   holds 349 keys and the request table 345 (690 distinct keys), including
 *   the embedding-model (`$acceptEmbeddingModels`), AI settings-search
 *   (`$startSearch`), URI-opener (`$canOpenUri`/`$openUri`), `$activate`,
 *   notebook serializer/kernel/renderer (`$saveNotebook`,
 *   `$provideKernelSourceActions`, `$provideVariables`,
 *   `$postRendererMessage`), tree checkbox/`$hasResolve`, comments
 *   `$updateCommentThread`, quick-diff diff information, data-channel/link-
 *   presentation, profile-content, custom-editor navigation and LF
 *   word-definition/unification-state callbacks (with their `notebook.*`,
 *   `comments.*`, `quickDiff.*`, `dataChannels.*`, `profileContent.*` and
 *   `ExtHost*$*` aliases). The remaining additions are the window focus/active
 *   routes (`$onDidChangeWindowFocus`/`$onDidChangeWindowActive` and their
 *   `ExtHostWindow$*` spellings), the editor-inset callbacks
 *   (`ExtHostEditorInsets$*`/`editorInsets.*`/`$onDidDispose`), the bare
 *   `$acceptEditorTabModel`/`$acceptTabGroupUpdate`/`$acceptTabOperation`
 *   aliases, and the extension test-runner requests
 *   (`$extensionTestsExecute`/`$test_latency`/`$test_up`/`$test_down`).
 *   The canonical-URI and edit-session-identity senders add no route keys:
 *   senders (`WorkspaceProvider.ProvideCanonicalUri` and
 *   `AnnounceWorkspaceFolderIdentity`) reach the existing
 *   `$provideCanonicalUri`/`$getEditSessionIdentifier`/
 *   `$provideEditSessionIdentityMatch`/`$onWillCreateEditSessionIdentity`
 *   routes, and `ReverseAudit` narrows the remaining workbench-only families
 *   per method (`WorkbenchOnlyReasons` empty; 15 files / 71 methods). The
 *   stock renderer's `MainThreadChatAgents2` calls the six `ExtHostChatAgents2` agent routes
 *   (requests `$invokeAgent`, `$provideChatSummary`, `$provideChatTitle`,
 *   `$provideFollowups`; notifications `$setRequestTools`,
 *   `$setYieldRequested`). The tables stay at 349 notifications and 345
 *   requests (690 distinct keys).
 * - `tree icon and notebook document changes preserve their wire
 *   data`: `TreeItemOf` keeps a vanilla `{ light, dark }` icon pair as
 *   `icon` + `iconDark`; the
 *   `ExtHostNotebookDocuments$acceptModelChanged` override normalizes kind 8
 *   (`outputs[].items[]`) and kind 9 (`outputItems[]`) raw events so each
 *   `valueBytes`/`value` becomes a real `VSBuffer`, wraps
 *   `{ rawEvents, versionId }` in `SerializableObjectWithBuffers` (plain
 *   `{ value }` fallback) and forwards dirty/metadata. No route keys are
 *   added; the tables stay at 349 notifications and 345 requests (690
 *   distinct keys).
 * - `routing and reply fixes add no route keys`: `url:openExternal`
 *   remains the URI-opener route (Mountain's `WindowUI` sends external
 *   `env.openExternal` schemes straight to `NativeHost/OpenExternal` and
 *   editor schemes through Sky's `EditorOpenDocument`), `showTextDocument`
 *   replies are mapped to the ext-host editor id by `Protocol/Relay`, message
 *   actions return the numeric handle/index, and `$onDidChangeBreakpoints`
 *   carries `{ added, changed: [], removed }`; the tables stay at 347
 *   notifications and 345 requests (690 distinct keys), and `ReverseAudit`
 *   keeps 15 files / 71 methods in `WorkbenchOnlyFileMethods`.
 * - `notebook ModelChange outputs revive valueBytes`: the
 *   `ExtHostNotebookDocuments$acceptModelChanged` override also revives
 *   kind-1 `ModelChange` `changes[][2][].outputs[].items[]` `valueBytes` into
 *   real `VSBuffer`s (kinds 8/9 still revive; other kinds pass through), wraps
 *   `{ rawEvents, versionId }` in `SerializableObjectWithBuffers` and forwards
 *   `isDirty`/`newMetadata`. No route keys are added: the tables stay at 349
 *   notifications and 345 requests (690 distinct keys).
 * - `extensionHostMessage is not mapped here`: `Main.ts` keeps forwarding it
 *   raw to the ext-host sink.
 * - `RelayMethod maps tree drop-file data to $tree:resolveDropFileData`: the
 *   Relay method table keeps Mountain's tree drop-file wire name.
 *
 * ## Limits
 *
 * - Uses a fake RPC proxy that records calls; no compiled Rest ext-host module
 *   is imported, so the method-name proof is the source audit recorded in the
 *   module contract.
 * - Workspace-delta tests always supply or pre-cache a workspace; seeding from
 *   `LAND_INIT_DATA_FILE` is covered by the payload-with-workspace path and the
 *   cached-state path, not by reading a file in the test.
 * - Does not exercise the live gRPC server or the ext-host RPC serialization.
 *
 * The test bodies and shared reverse fixtures live in `Test/Reverse/`; this
 * module is the thin Vitest router that registers them.
 */

import { describe, it } from "vitest";

import AcknowledgeConfigurationChangeTest from "./Reverse/Function/AcknowledgeConfigurationChange.js";

import ActivateByEventTest from "./Reverse/Function/ActivateByEvent.js";

import ActivateWithReasonTest from "./Reverse/Function/ActivateWithReason.js";

import AdaptTreeChildrenRepliesTest from "./Reverse/Function/AdaptTreeChildrenReplies.js";

import ApplyConfigurationChangedTest from "./Reverse/Function/ApplyConfigurationChanged.js";

import ApplyWorkspaceDeltaToCacheTest from "./Reverse/Function/ApplyWorkspaceDeltaToCache.js";

import AuthenticationAndMCPRoutesTest from "./Reverse/Function/AuthenticationAndMCPRoutes.js";

import BatchFileDecorationRequestsTest from "./Reverse/Function/BatchFileDecorationRequests.js";

import BuildExtensionDeltaTest from "./Reverse/Function/BuildExtensionDelta.js";

import CoerceProgressCancelHandleTest from "./Reverse/Function/CoerceProgressCancelHandle.js";

import CoerceSemanticTokenResultIDsTest from "./Reverse/Function/CoerceSemanticTokenResultIDs.js";

import CoverEveryLifecycleSenderTest from "./Reverse/Function/CoverEveryLifecycleSender.js";

import CustomEditorShimsTest from "./Reverse/Function/CustomEditorShims.js";

import DebugFocusStackFrameTest from "./Reverse/Function/DebugFocusStackFrame.js";

import DecodeSemanticTokenRepliesTest from "./Reverse/Function/DecodeSemanticTokenReplies.js";

import DeriveAuthenticationSessionAndAccountsTest from "./Reverse/Function/DeriveAuthenticationSessionAndAccounts.js";

import DisposeWebviewAfterResolveTest from "./Reverse/Function/DisposeWebviewAfterResolve.js";

import FileSystemRequestsTest from "./Reverse/Function/FileSystemRequests.js";

import ForwardCompletionTriggerContextTest from "./Reverse/Function/ForwardCompletionTriggerContext.js";

import ForwardHoverContextAndSemanticResultIDTest from "./Reverse/Function/ForwardHoverContextAndSemanticResultID.js";

import IgnoreExtensionHostMessageTest from "./Reverse/Function/IgnoreExtensionHostMessage.js";

import LanguageFeatureAndSCMHistoryRoutesTest from "./Reverse/Function/LanguageFeatureAndSCMHistoryRoutes.js";

import LanguageFileOperationAndSecretRoutesTest from "./Reverse/Function/LanguageFileOperationAndSecretRoutes.js";

import LanguageModelNotificationsTest from "./Reverse/Function/LanguageModelNotifications.js";

import LowFrequencyCallbacksTest from "./Reverse/Function/LowFrequencyCallbacks.js";

import MapDropFileDataMethodTest from "./Reverse/Function/MapDropFileDataMethod.js";

import MapTabInputDescriptorsTest from "./Reverse/Function/MapTabInputDescriptors.js";

import ModelDocumentAndThemeNotificationsTest from "./Reverse/Function/ModelDocumentAndThemeNotifications.js";

import NotebookSerializerStatusBarAndLanguageModelBuffersTest from "./Reverse/Function/NotebookSerializerStatusBarAndLanguageModelBuffers.js";

import PreserveTreeIconPairTest from "./Reverse/Function/PreserveTreeIconPair.js";

import RebuildLanguageFeatureArgumentsTest from "./Reverse/Function/RebuildLanguageFeatureArguments.js";

import RebuildPasteDropAndHierarchyArgumentsTest from "./Reverse/Function/RebuildPasteDropAndHierarchyArguments.js";

import RejectCachedConfigurationSnapshotTest from "./Reverse/Function/RejectCachedConfigurationSnapshot.js";

import RejectInvalidJSONAndHandleTest from "./Reverse/Function/RejectInvalidJSONAndHandle.js";

import RejectInvalidLanguageFeaturePayloadsTest from "./Reverse/Function/RejectInvalidLanguageFeaturePayloads.js";

import RejectInvalidRouteFieldsTest from "./Reverse/Function/RejectInvalidRouteFields.js";

import RejectMissingConfigurationTest from "./Reverse/Function/RejectMissingConfiguration.js";

import RejectMissingRPCTest from "./Reverse/Function/RejectMissingRPC.js";

import RejectUnmappedMethodsTest from "./Reverse/Function/RejectUnmappedMethods.js";

import ResolveReleaseAndInlineRoutesTest from "./Reverse/Function/ResolveReleaseAndInlineRoutes.js";

import ReviveNotebookModelChangeOutputsTest from "./Reverse/Function/ReviveNotebookModelChangeOutputs.js";

import ReviveNotebookOutputBuffersTest from "./Reverse/Function/ReviveNotebookOutputBuffers.js";

import RouteNotebookWillSaveTest from "./Reverse/Function/RouteNotebookWillSave.js";

import RouteSCMMethodsTest from "./Reverse/Function/RouteSCMMethods.js";

import RouteSkyMethodsTest from "./Reverse/Function/RouteSkyMethods.js";

import RouteWorkspaceFolderDeltaTest from "./Reverse/Function/RouteWorkspaceFolderDelta.js";

import SCMValidateInputTest from "./Reverse/Function/SCMValidateInput.js";

import SendNullWorkspaceTest from "./Reverse/Function/SendNullWorkspace.js";

import StatusBarCommandAndDebugRequestsTest from "./Reverse/Function/StatusBarCommandAndDebugRequests.js";

import StorageTelemetryTunnelAndBrowserCallbacksTest from "./Reverse/Function/StorageTelemetryTunnelAndBrowserCallbacks.js";

import SuppressDuplicateConfigurationChangeTest from "./Reverse/Function/SuppressDuplicateConfigurationChange.js";

import TerminalProviderCallbacksTest from "./Reverse/Function/TerminalProviderCallbacks.js";

import TerminalTaskAndDebugNotificationsTest from "./Reverse/Function/TerminalTaskAndDebugNotifications.js";

import TreeDragAndDropTest from "./Reverse/Function/TreeDragAndDrop.js";

import WaitForWebviewViewStateResolutionTest from "./Reverse/Function/WaitForWebviewViewStateResolution.js";

import WebviewDeserializeTest from "./Reverse/Function/WebviewDeserialize.js";

import WebviewDisposePanelsAndViewsTest from "./Reverse/Function/WebviewDisposePanelsAndViews.js";

import WebviewMessageTest from "./Reverse/Function/WebviewMessage.js";

import WebviewResolveViewTest from "./Reverse/Function/WebviewResolveView.js";

import WebviewViewStatePanelsTest from "./Reverse/Function/WebviewViewStatePanels.js";

import WorkspaceTrustMCPAndEditSessionRoutesTest from "./Reverse/Function/WorkspaceTrustMCPAndEditSessionRoutes.js";

import WrapMethodFailuresTest from "./Reverse/Function/WrapMethodFailures.js";

describe("Cocoon reverse bridge", () => {
	it(
		"routes Sky methods to the vanilla ExtHostContext proxies",

		RouteSkyMethodsTest,
	);

	it(
		"language-feature routes rebuild Mountain's argument arrays",

		RebuildLanguageFeatureArgumentsTest,
	);

	it(
		"language-feature completion routes forward trigger context, position and cancellation",

		ForwardCompletionTriggerContextTest,
	);

	it(
		"language-feature semantic-token routes decode VSBuffer replies",

		DecodeSemanticTokenRepliesTest,
	);

	it(
		"language-feature routes forward optional hover context and previous semantic result id",

		ForwardHoverContextAndSemanticResultIDTest,
	);

	it(
		"coerces threaded semantic-token previous result ids to adapter integers",

		CoerceSemanticTokenResultIDsTest,
	);

	it(
		"language-feature file decoration batches and unwraps the reply",

		BatchFileDecorationRequestsTest,
	);

	it(
		"language-feature routes reject non-array payloads and missing fields",

		RejectInvalidLanguageFeaturePayloadsTest,
	);

	it(
		"webview.message serializes the message and calls ExtHostWebviews.$onMessage",

		WebviewMessageTest,
	);

	it(
		"webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView with a cancellation stub",

		WebviewResolveViewTest,
	);

	it(
		"webview.viewState for panels builds the handle map and converts viewColumn",

		WebviewViewStatePanelsTest,
	);

	it(
		"webview.viewState for a view waits for webview.resolveView",

		WaitForWebviewViewStateResolutionTest,
	);

	it(
		"webview.dispose routes panels and views to their own dispose methods",

		WebviewDisposePanelsAndViewsTest,
	);

	it(
		"webview.dispose before resolve disposes after resolve",

		DisposeWebviewAfterResolveTest,
	);

	it(
		"progress.cancel coerces Sky's stringified numeric handle",

		CoerceProgressCancelHandleTest,
	);

	it(
		"configuration.changed applies the normalized configuration and change",

		ApplyConfigurationChangedTest,
	);

	it(
		"configuration.change applies full payloads and acknowledges keys-only",

		AcknowledgeConfigurationChangeTest,
	);

	it(
		"configuration.changed without data or cache is an explicit error",

		RejectMissingConfigurationTest,
	);

	it(
		"configuration.changed never falls back to a cached snapshot when payload data is missing",

		RejectCachedConfigurationSnapshotTest,
	);

	it(
		"configuration.changed forwards a changed CSS lint value and suppresses exact repeats",

		SuppressDuplicateConfigurationChangeTest,
	);

	it(
		"$deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData",

		RouteWorkspaceFolderDeltaTest,
	);

	it(
		"$deltaWorkSpaceFolders applies a workspace-less delta to the cached workspace",

		ApplyWorkspaceDeltaToCacheTest,
	);

	it(
		"$deltaWorkSpaceFolders with workspace null sends null",

		SendNullWorkspaceTest,
	);

	it(
		"$deltaExtensions builds a vanilla delta and calls ExtHostExtensionService",

		BuildExtensionDeltaTest,
	);

	it(
		"$activateByEvent calls ExtHostExtensionService.$activateByEvent",

		ActivateByEventTest,
	);

	it(
		"$activate calls ExtHostExtensionService.$activate with a normalized reason",

		ActivateWithReasonTest,
	);

	it(
		"tree.handleDrag, tree.handleDrop and tree.releaseDragOperation call ExtHostTreeViews",

		TreeDragAndDropTest,
	);

	it(
		"scm.* routes call ExtHostSCM with normalized payloads",

		RouteSCMMethodsTest,
	);

	it(
		"scm.validateInput returns the ext host's validation tuple unchanged",

		SCMValidateInputTest,
	);

	it(
		"language-feature and SCM history routes reach their proxies",

		LanguageFeatureAndSCMHistoryRoutesTest,
	);

	it(
		"webview.deserialize calls ExtHostWebviewPanels.$deserializeWebviewPanel",

		WebviewDeserializeTest,
	);

	it(
		"custom-editor legacy shims map to ExtHostCustomEditors.$onSave and $resolveCustomEditor",

		CustomEditorShimsTest,
	);

	it(
		"debug.focusStackFrame maps focus DTOs and clears on null",

		DebugFocusStackFrameTest,
	);

	it(
		"new routes reject missing required fields and invalid focus",

		RejectInvalidRouteFieldsTest,
	);

	it(
		"unknown methods answer explicit unmapped errors",

		RejectUnmappedMethodsTest,
	);

	it(
		"invalid JSON and missing handles are explicit InvalidArgument errors",

		RejectInvalidJSONAndHandleTest,
	);

	it(
		"known-method failures are wrapped with the method name",

		WrapMethodFailuresTest,
	);

	it(
		"extensionHostMessage is not mapped here",

		IgnoreExtensionHostMessageTest,
	);

	it("CreateReverse rejects a missing RPC", RejectMissingRPCTest);

	it(
		"RelayMethod maps tree drop-file data to $tree:resolveDropFileData",

		MapDropFileDataMethodTest,
	);

	it(
		"model, document, file-operation and theme notifications reach their proxies",

		ModelDocumentAndThemeNotificationsTest,
	);

	it(
		"terminal, task, authentication, debug and tree notifications reach their proxies",

		TerminalTaskAndDebugNotificationsTest,
	);

	it(
		"status-bar, commands, content, tree and debug requests reach their proxies",

		StatusBarCommandAndDebugRequestsTest,
	);

	it(
		"ExtHostAuthentication$getSession and $getAccounts derive from $getSessions",

		DeriveAuthenticationSessionAndAccountsTest,
	);

	it(
		"tree child requests adapt ExtHostTreeViews.$getChildren replies",

		AdaptTreeChildrenRepliesTest,
	);

	it(
		"preserves a { light, dark } tree icon pair as icon + iconDark",

		PreserveTreeIconPairTest,
	);

	it(
		"fs.* requests call ExtHostFileSystem and convert base64 buffers",

		FileSystemRequestsTest,
	);

	it(
		"language, will-file-operation and secret routes reach their proxies",

		LanguageFileOperationAndSecretRoutesTest,
	);

	it(
		"language-feature resolve, release and inline routes reach ExtHostLanguageFeatures",

		ResolveReleaseAndInlineRoutesTest,
	);

	it(
		"language-feature prepare/resolve/release/inline lifecycle routes cover every sender",

		CoverEveryLifecycleSenderTest,
	);

	it(
		"language-model model, access-list and tool notifications reach their proxies",

		LanguageModelNotificationsTest,
	);

	it(
		"workspace trust, MCP, debug-visualizer and edit-session routes reach their proxies",

		WorkspaceTrustMCPAndEditSessionRoutesTest,
	);

	it(
		"storage, telemetry, tunnel and browser callbacks reach their proxies",

		StorageTelemetryTunnelAndBrowserCallbacksTest,
	);

	it(
		"terminal provider callback routes reach ExtHostTerminalService",

		TerminalProviderCallbacksTest,
	);

	it(
		"authentication and MCP routes reach their proxies",

		AuthenticationAndMCPRoutesTest,
	);

	it(
		"notebook serializer, status bar and LM buffer routes reach their proxies",

		NotebookSerializerStatusBarAndLanguageModelBuffersTest,
	);

	it(
		"notebook document changes revive output buffers and forward metadata",

		ReviveNotebookOutputBuffersTest,
	);

	it(
		"notebook ModelChange outputs revive valueBytes and forward metadata",

		ReviveNotebookModelChangeOutputsTest,
	);

	it(
		"document.willSave routes notebook payloads to the notebook save participant",

		RouteNotebookWillSaveTest,
	);

	it(
		"language-feature paste, drop, hierarchy and lifecycle routes rebuild arguments",

		RebuildPasteDropAndHierarchyArgumentsTest,
	);

	it(
		"low-frequency callbacks reach the vanilla ExtHost proxies",

		LowFrequencyCallbacksTest,
	);

	it(
		"maps Sky tab input descriptors to vanilla TabInputKind DTOs",

		MapTabInputDescriptorsTest,
	);
});
