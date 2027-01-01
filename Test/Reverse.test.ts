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
 */

import { describe, expect, it } from "vitest";

import { RelayMethod } from "../Source/Protocol/Relay.js";
import {
	CancellationTokenStub,
	CreateReverse,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../Source/Protocol/Reverse.js";
import { gRPCStatus } from "../Source/Protocol/Server.js";
import { MarkRelayedDocumentAdded } from "../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

interface Call {
	Shape: string;

	Method: string;

	Args: any[];
}

const ExtHostContext: Record<string, { nid: number; sid: string }> = {
	ExtHostAuthentication: { nid: 14, sid: "ExtHostAuthentication" },

	ExtHostBrowsers: { nid: 29, sid: "ExtHostBrowsers" },

	ExtHostChatProvider: { nid: 30, sid: "ExtHostChatProvider" },

	ExtHostCommands: { nid: 15, sid: "ExtHostCommands" },

	ExtHostConfiguration: { nid: 5, sid: "ExtHostConfiguration" },

	ExtHostCustomEditors: { nid: 8, sid: "ExtHostCustomEditors" },

	ExtHostDebugService: { nid: 9, sid: "ExtHostDebugService" },

	ExtHostDecorations: { nid: 12, sid: "ExtHostDecorations" },

	ExtHostDocumentContentProviders: {
		nid: 16,

		sid: "ExtHostDocumentContentProviders",
	},

	ExtHostDocumentSaveParticipant: {
		nid: 17,

		sid: "ExtHostDocumentSaveParticipant",
	},

	ExtHostDocuments: { nid: 18, sid: "ExtHostDocuments" },

	ExtHostDocumentsAndEditors: {
		nid: 19,

		sid: "ExtHostDocumentsAndEditors",
	},

	ExtHostEditorTabs: { nid: 27, sid: "ExtHostEditorTabs" },

	ExtHostEditors: { nid: 28, sid: "ExtHostEditors" },

	ExtHostExtensionService: { nid: 7, sid: "ExtHostExtensionService" },

	ExtHostFileSystem: { nid: 26, sid: "ExtHostFileSystem" },

	ExtHostFileSystemEventService: {
		nid: 20,

		sid: "ExtHostFileSystemEventService",
	},

	ExtHostLanguageFeatures: { nid: 13, sid: "ExtHostLanguageFeatures" },

	ExtHostLanguageModelTools: {
		nid: 31,

		sid: "ExtHostLanguageModelTools",
	},

	ExtHostLanguages: { nid: 32, sid: "ExtHostLanguages" },

	ExtHostMcp: { nid: 33, sid: "ExtHostMcp" },

	ExtHostNotebook: { nid: 38, sid: "ExtHostNotebook" },

	ExtHostNotebookDocumentSaveParticipant: {
		nid: 44,

		sid: "ExtHostNotebookDocumentSaveParticipant",
	},

	ExtHostNotebookDocuments: { nid: 39, sid: "ExtHostNotebookDocuments" },

	ExtHostOutputService: { nid: 40, sid: "ExtHostOutputService" },

	ExtHostProgress: { nid: 1, sid: "ExtHostProgress" },

	ExtHostSCM: { nid: 10, sid: "ExtHostSCM" },

	ExtHostSecretState: { nid: 34, sid: "ExtHostSecretState" },

	ExtHostShare: { nid: 41, sid: "ExtHostShare" },

	ExtHostStatusBar: { nid: 21, sid: "ExtHostStatusBar" },

	ExtHostStorage: { nid: 35, sid: "ExtHostStorage" },

	ExtHostTask: { nid: 22, sid: "ExtHostTask" },

	ExtHostTelemetry: { nid: 36, sid: "ExtHostTelemetry" },

	ExtHostTerminalService: { nid: 23, sid: "ExtHostTerminalService" },

	ExtHostTerminalShellIntegration: {
		nid: 24,

		sid: "ExtHostTerminalShellIntegration",
	},

	ExtHostTheming: { nid: 25, sid: "ExtHostTheming" },

	ExtHostTreeViews: { nid: 11, sid: "ExtHostTreeViews" },

	ExtHostTunnelService: { nid: 37, sid: "ExtHostTunnelService" },

	ExtHostWebviewPanels: { nid: 2, sid: "ExtHostWebviewPanels" },

	ExtHostWebviewViews: { nid: 3, sid: "ExtHostWebviewViews" },

	ExtHostWebviews: { nid: 4, sid: "ExtHostWebviews" },

	ExtHostWindow: { nid: 42, sid: "ExtHostWindow" },

	ExtHostWorkspace: { nid: 6, sid: "ExtHostWorkspace" },
};

function FakeRPC(): { Calls: Call[]; getProxy(Identifier: any): any } {
	const Calls: Call[] = [];

	const Proxies = new Map<string, any>();

	for (const [Shape, Identifier] of Object.entries(ExtHostContext)) {
		Proxies.set(
			Identifier.sid,

			new Proxy(
				{},

				{
					get: (Target: any, Name: string | symbol) => {
						if (
							typeof Name !== "string" ||
							Name.charCodeAt(0) !== 36
						) {
							return Target[Name];
						}

						return async (...Args: any[]) => {
							Calls.push({ Args, Method: Name, Shape });

							return undefined;
						};
					},
				},
			),
		);
	}

	return {
		Calls,

		getProxy: (Identifier: any) => Proxies.get(Identifier.sid),
	};
}

function ShapeOf(Route: any, Payload: any): string {
	return typeof Route?.Shape === "function"
		? Route.Shape(Payload)
		: String(Route?.Shape);
}

function RouteProxyOf(Route: any, Payload: any): string {
	return typeof Route?.Proxy === "function"
		? Route.Proxy(Payload)
		: String(Route?.Proxy);
}

describe("Cocoon reverse bridge", () => {
	it("routes Sky methods to the vanilla ExtHostContext proxies", () => {
		expect(Object.keys(ReverseRegistry.Notifications).sort()).toEqual([
			"$acceptActiveColorTheme",

			"$acceptActiveTerminalChanged",

			"$acceptConfigurationChanged",

			"$acceptDebugSessionNameChanged",

			"$acceptDefaultProfile",

			"$acceptDiagnosticsChanged",

			"$acceptDidCreateFiles",

			"$acceptDidDeleteFiles",

			"$acceptDidExecuteCommand",

			"$acceptDidRenameFiles",

			"$acceptDirtyStateChanged",

			"$acceptDocumentAndEditorsDelta",

			"$acceptEditorTabModel",

			"$acceptEditorViewColumns",

			"$acceptEditorVisibleRangesChanged",

			"$acceptEmbeddingModels",

			"$acceptEncodingChanged",

			"$acceptExecutedTerminalCommand",

			"$acceptInlineCompletionsUnificationState",

			"$acceptKernelMessageFromRenderer",

			"$acceptLanguageIds",

			"$acceptLinkPresentation",

			"$acceptLinkPresentationRules",

			"$acceptMarkersChange",

			"$acceptModelAdded",

			"$acceptModelChanged",

			"$acceptModelLanguageChanged",

			"$acceptModelRemoved",

			"$acceptModelSaved",

			"$acceptNotebookAssociation",

			"$acceptProcessAckDataEvent",

			"$acceptProcessInput",

			"$acceptProcessRequestCwd",

			"$acceptProcessRequestInitialCwd",

			"$acceptProcessResize",

			"$acceptProcessShutdown",

			"$acceptReadonlyStateChanged",

			"$acceptSourceControlDiffInformation",

			"$acceptStaticEntries",

			"$acceptSyntaxHighlightingThemeChanged",

			"$acceptTabGroupUpdate",

			"$acceptTabOperation",

			"$acceptTabsChanged",

			"$acceptTerminalClosed",

			"$acceptTerminalCwdChange",

			"$acceptTerminalDimensions",

			"$acceptTerminalInteraction",

			"$acceptTerminalMaximumDimensions",

			"$acceptTerminalOpened",

			"$acceptTerminalProcessData",

			"$acceptTerminalProcessExit",

			"$acceptTerminalProcessId",

			"$acceptTerminalSelection",

			"$acceptTerminalShellExecutionEnd",

			"$acceptTerminalShellExecutionStart",

			"$acceptTerminalShellIntegrationActivated",

			"$acceptTerminalShellType",

			"$acceptTerminalStateChanged",

			"$acceptTerminalTitleChange",

			"$acceptTextEditorDiffInformationChanged",

			"$acceptTextEditorOptionsChanged",

			"$acceptTextEditorViewColumnChanged",

			"$acceptValue",

			"$acceptVisibleEditorsChanged",

			"$acceptVisibleRangesChanged",

			"$acceptWorkspaceData",

			"$acceptWorkspaceFolderLocations",

			"$activateLink",

			"$changeCheckboxState",

			"$closeTerminal",

			"$closeTunnel",

			"$cwdChange",

			"$deleteCommentThread",

			"$deltaWorkSpaceFolders",

			"$disposeCustomTextEditorNavigation",

			"$disposeLinkPresentationWatcher",

			"$fileWatcher:event",

			"$freeInlineCompletionsList",

			"$handleInlineCompletionDidShow",

			"$handleInlineCompletionEndOfLifetime",

			"$handleInlineCompletionPartialAccept",

			"$handleInlineCompletionRejection",

			"$handleInlineCompletionSetCurrentModelId",

			"$handleInlineCompletionSetProviderOption",

			"$handleTextSearchResult",

			"$initEnvironmentVariableCollections",

			"$initializeConfiguration",

			"$initializeTelemetryLevel",

			"$onDidChangeActiveNativeWindowHandle",

			"$onDidChangeAuthenticationSessions",

			"$onDidChangeBreakpoints",

			"$onDidChangeDynamicAuthProviderTokens",

			"$onDidChangeMcpServerDefinitions",

			"$onDidChangeOnBatteryPower",

			"$onDidChangePassword",

			"$onDidChangeSpeedLimit",

			"$onDidChangeTelemetryLevel",

			"$onDidChangeThermalState",

			"$onDidChangeWindowActive",

			"$onDidChangeWindowFocus",

			"$onDidChangeWorkspaceTrustedFolders",

			"$onDidDispose",

			"$onDidEndTaskProblemMatchers",

			"$onDidGrantWorkspaceTrust",

			"$onDidLockScreen",

			"$onDidReceiveData",

			"$onDidReceiveMessage",

			"$onDidResume",

			"$onDidStartTaskProblemMatchers",

			"$onDidSuspend",

			"$onDidTunnelsChange",

			"$onDidUnlockScreen",

			"$onDidUnregisterAuthenticationProvider",

			"$onFileEvent",

			"$onInputBoxValueChange",

			"$onMessage",

			"$onMissingCsp",

			"$onWillShutdown",

			"$postRendererMessage",

			"$registerCandidateFinder",

			"$releaseCallHierarchy",

			"$releaseCodeActions",

			"$releaseCodeLenses",

			"$releaseCompletionItems",

			"$releaseCustomTextEditorViewState",

			"$releaseDocumentLinks",

			"$releaseDocumentOnDropEdits",

			"$releaseDocumentSemanticTokens",

			"$releaseHover",

			"$releaseInlayHints",

			"$releasePasteEdits",

			"$releaseSignatureHelp",

			"$releaseTypeHierarchy",

			"$releaseWorkspaceSymbols",

			"$sendMessage",

			"$setLogLevel",

			"$setSelectedSourceControl",

			"$setVisibleChannel",

			"$setWordDefinitions",

			"$shellEnvChange",

			"$shellExecutionData",

			"$shellExecutionEnd",

			"$shellExecutionStart",

			"$shellIntegrationChange",

			"$shutdown",

			"$startMcp",

			"$stopMcp",

			"$treeView:checkboxChanged",

			"$treeView:collapseElement",

			"$treeView:expandElement",

			"$treeView:selectionChanged",

			"$treeView:visibilityChanged",

			"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",

			"ExtHostAuthentication$onDidUnregisterAuthenticationProvider",

			"ExtHostBrowsers$onCDPSessionClosed",

			"ExtHostBrowsers$onCDPSessionMessage",

			"ExtHostBrowsers$onDidChangeActiveBrowserTab",

			"ExtHostBrowsers$onDidChangeBrowserTabState",

			"ExtHostBrowsers$onDidCloseBrowserTab",

			"ExtHostBrowsers$onDidOpenBrowserTab",

			"ExtHostChatAgents2$onDidChangeCustomAgents",

			"ExtHostChatAgents2$onDidChangeHooks",

			"ExtHostChatAgents2$onDidChangeInstructions",

			"ExtHostChatAgents2$onDidChangePlugins",

			"ExtHostChatAgents2$onDidChangeSkills",

			"ExtHostChatAgents2$onDidChangeSlashCommands",

			"ExtHostChatAgents2$setRequestTools",

			"ExtHostChatAgents2$setYieldRequested",

			"ExtHostChatProvider$acceptResponseDone",

			"ExtHostChatProvider$acceptResponsePart",

			"ExtHostChatProvider$cancelLanguageModelChatRequest",

			"ExtHostChatProvider$onChatModelsChange",

			"ExtHostChatProvider$updateModelAccesslist",

			"ExtHostComments$deleteCommentThread",

			"ExtHostCustomEditors$disposeCustomDocument",

			"ExtHostCustomEditors$disposeCustomTextEditorNavigation",

			"ExtHostCustomEditors$disposeEdits",

			"ExtHostCustomEditors$onMoveCustomEditor",

			"ExtHostCustomEditors$releaseCustomTextEditorViewState",

			"ExtHostCustomEditors$resolveCustomEditor",

			"ExtHostDataChannels$acceptLinkPresentation",

			"ExtHostDataChannels$acceptLinkPresentationRules",

			"ExtHostDataChannels$disposeLinkPresentationWatcher",

			"ExtHostDataChannels$onDidReceiveData",

			"ExtHostDebug$onDidChangeActiveDebugSession",

			"ExtHostDebug$onDidReceiveDebugSessionCustomEvent",

			"ExtHostDebug$onDidStartDebugSession",

			"ExtHostDebug$onDidTerminateDebugSession",

			"ExtHostDebug$sendDAMessage",

			"ExtHostDebugService$acceptBreakpointsDelta",

			"ExtHostDebugService$acceptDebugSessionActiveChanged",

			"ExtHostDebugService$acceptDebugSessionCustomEvent",

			"ExtHostDebugService$acceptDebugSessionNameChanged",

			"ExtHostDebugService$acceptDebugSessionStarted",

			"ExtHostDebugService$acceptDebugSessionTerminated",

			"ExtHostDebugService$acceptStackFrameFocus",

			"ExtHostDebugService$disposeDebugVisualizers",

			"ExtHostDebugService$disposeVisualizedTree",

			"ExtHostDebugService$executeDebugVisualizerCommand",

			"ExtHostDebugService$sendDAMessage",

			"ExtHostDocuments$acceptDirtyStateChanged",

			"ExtHostDocuments$acceptEncodingChanged",

			"ExtHostDocuments$acceptModelLanguageChanged",

			"ExtHostDocuments$acceptReadonlyStateChanged",

			"ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta",

			"ExtHostEditorInsets$onDidDispose",

			"ExtHostEditorInsets$onDidReceiveMessage",

			"ExtHostEditorTabs$acceptEditorTabModel",

			"ExtHostEditorTabs$acceptTabGroupUpdate",

			"ExtHostEditorTabs$acceptTabOperation",

			"ExtHostEditors$acceptEditorDiffInformation",

			"ExtHostEditors$acceptEditorPositionData",

			"ExtHostEditors$acceptEditorPropertiesChanged",

			"ExtHostEditors$acceptEditorVisibleRangesChanged",

			"ExtHostEmbeddings$acceptEmbeddingModels",

			"ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState",

			"ExtHostLanguageFeatures$setWordDefinitions",

			"ExtHostLanguageModelTools$onDidChangeTools",

			"ExtHostLanguages$acceptLanguageIds",

			"ExtHostLanguages$acceptSyntaxHighlightingThemeChanged",

			"ExtHostLogLevelServiceShape$setLogLevel",

			"ExtHostLoggerService$setLogLevel",

			"ExtHostMcp$onDidChangeMcpServerDefinitions",

			"ExtHostMcp$sendMessage",

			"ExtHostMcp$startMcp",

			"ExtHostMcp$stopMcp",

			"ExtHostNotebook$acceptDocumentAndEditorsDelta",

			"ExtHostNotebook$releaseNotebookCellStatusBarItems",

			"ExtHostNotebookDocuments$acceptDirtyStateChanged",

			"ExtHostNotebookDocuments$acceptModelChanged",

			"ExtHostNotebookDocuments$acceptModelSaved",

			"ExtHostNotebookEditors$acceptEditorPropertiesChanged",

			"ExtHostNotebookEditors$acceptEditorViewColumns",

			"ExtHostNotebookKernels$acceptKernelMessageFromRenderer",

			"ExtHostNotebookKernels$acceptNotebookAssociation",

			"ExtHostNotebookRenderers$postRendererMessage",

			"ExtHostOutputService$setVisibleChannel",

			"ExtHostPower$onDidChangeOnBatteryPower",

			"ExtHostPower$onDidChangeSpeedLimit",

			"ExtHostPower$onDidChangeThermalState",

			"ExtHostPower$onDidLockScreen",

			"ExtHostPower$onDidResume",

			"ExtHostPower$onDidSuspend",

			"ExtHostPower$onDidUnlockScreen",

			"ExtHostPower$onWillShutdown",

			"ExtHostQuickDiff$acceptSourceControlDiffInformation",

			"ExtHostSCM$onInputBoxValueChange",

			"ExtHostSCM$setSelectedSourceControl",

			"ExtHostSecretState$onDidChangePassword",

			"ExtHostStatusBar$acceptStaticEntries",

			"ExtHostStorage$acceptValue",

			"ExtHostTask$OnDidEndTask",

			"ExtHostTask$onDidEndTask",

			"ExtHostTask$onDidEndTaskProblemMatchers",

			"ExtHostTask$onDidEndTaskProcess",

			"ExtHostTask$onDidStartTask",

			"ExtHostTask$onDidStartTaskProblemMatchers",

			"ExtHostTask$onDidStartTaskProcess",

			"ExtHostTask$onWillStartTask",

			"ExtHostTaskService$OnDidEndTask",

			"ExtHostTaskService$onDidEndTask",

			"ExtHostTaskService$onDidEndTaskProblemMatchers",

			"ExtHostTaskService$onDidEndTaskProcess",

			"ExtHostTaskService$onDidStartTask",

			"ExtHostTaskService$onDidStartTaskProblemMatchers",

			"ExtHostTaskService$onDidStartTaskProcess",

			"ExtHostTaskService$onWillStartTask",

			"ExtHostTelemetry$initializeTelemetryLevel",

			"ExtHostTelemetry$onDidChangeTelemetryLevel",

			"ExtHostTerminalService$acceptActiveTerminalChanged",

			"ExtHostTerminalService$acceptDefaultProfile",

			"ExtHostTerminalService$acceptDidExecuteCommand",

			"ExtHostTerminalService$acceptProcessAckDataEvent",

			"ExtHostTerminalService$acceptProcessInput",

			"ExtHostTerminalService$acceptProcessRequestCwd",

			"ExtHostTerminalService$acceptProcessRequestInitialCwd",

			"ExtHostTerminalService$acceptProcessResize",

			"ExtHostTerminalService$acceptProcessShutdown",

			"ExtHostTerminalService$acceptTerminalClosed",

			"ExtHostTerminalService$acceptTerminalDimensions",

			"ExtHostTerminalService$acceptTerminalInteraction",

			"ExtHostTerminalService$acceptTerminalMaximumDimensions",

			"ExtHostTerminalService$acceptTerminalOpened",

			"ExtHostTerminalService$acceptTerminalProcessData",

			"ExtHostTerminalService$acceptTerminalProcessId",

			"ExtHostTerminalService$acceptTerminalSelection",

			"ExtHostTerminalService$acceptTerminalShellType",

			"ExtHostTerminalService$acceptTerminalTitleChange",

			"ExtHostTerminalService$activateLink",

			"ExtHostTerminalService$initEnvironmentVariableCollections",

			"ExtHostTerminalShellIntegration$closeTerminal",

			"ExtHostTerminalShellIntegration$cwdChange",

			"ExtHostTerminalShellIntegration$shellEnvChange",

			"ExtHostTerminalShellIntegration$shellExecutionData",

			"ExtHostTerminalShellIntegration$shellExecutionEnd",

			"ExtHostTerminalShellIntegration$shellExecutionStart",

			"ExtHostTerminalShellIntegration$shellIntegrationChange",

			"ExtHostTesting$acceptDiff",

			"ExtHostTesting$cancelExtensionTestRun",

			"ExtHostTesting$disposeRun",

			"ExtHostTesting$disposeTestFollowups",

			"ExtHostTesting$publishTestResults",

			"ExtHostTesting$setDefaultRunProfiles",

			"ExtHostTreeViews$changeCheckboxState",

			"ExtHostTunnelService$closeTunnel",

			"ExtHostTunnelService$onDidTunnelsChange",

			"ExtHostTunnelService$registerCandidateFinder",

			"ExtHostWebviews$onMissingCsp",

			"ExtHostWindow$onDidChangeActiveNativeWindowHandle",

			"ExtHostWindow$onDidChangeWindowActive",

			"ExtHostWindow$onDidChangeWindowFocus",

			"ExtHostWorkspace$acceptWorkspaceFolderLocations",

			"ExtHostWorkspace$handleTextSearchResult",

			"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders",

			"ExtHostWorkspace$onDidGrantWorkspaceTrust",

			"comments.deleteCommentThread",

			"configuration.change",

			"configuration.changed",

			"dataChannels.onDidReceiveData",

			"document.willSave",

			"editorInsets.onDidDispose",

			"editorInsets.onDidReceiveMessage",

			"extensionHost.close",

			"extensionHost.reload",

			"notebook.postRendererMessage",

			"notebook.releaseNotebookCellStatusBarItems",

			"progress.cancel",

			"quickDiff.acceptSourceControlDiffInformation",

			"quickInput.onDidAccept",

			"quickInput.onDidChangeActive",

			"quickInput.onDidChangeSelection",

			"quickInput.onDidChangeValue",

			"quickInput.onDidHide",

			"quickInput.onDidTriggerButton",

			"quickInput.onDidTriggerItemButton",

			"quickInput.onItemSelected",

			"test.acceptDiff",

			"test.cancelExtensionTestRun",

			"test.disposeRun",

			"test.disposeTestFollowups",

			"test.publishTestResults",

			"test.setDefaultRunProfiles",

			"tree.releaseDragOperation",

			"url:openExternal",

			"webview.dispose",

			"webview.message",

			"webview.viewState",

			"window.didChangeActiveTextEditor",

			"window.didChangeTextEditorSelection",
		]);

		expect(Object.keys(ReverseRegistry.Requests).sort()).toEqual([
			"$acceptProcessRequestLatency",

			"$activate",

			"$activateByEvent",

			"$canOpenUri",

			"$cancelCells",

			"$captureCustomTextEditorViewState",

			"$clearCache",

			"$createCommentThreadTemplate",

			"$createContributedProfileTerminal",

			"$createLinkPresentationWatcher",

			"$createSession",

			"$createSessionFromChallenges",

			"$deltaExtensions",

			"$enableExtensionHostSearch",

			"$executeCells",

			"$executeResourceCommand",

			"$expandEnvironmentVariables",

			"$extensionTestsExecute",

			"$findExecutable",

			"$getAIName",

			"$getChildren",

			"$getSessions",

			"$getSessionsFromChallenges",

			"$hasResolve",

			"$jsonTasksSupported",

			"$onWillRunFileOperation",

			"$openUri",

			"$prepareCallHierarchy",

			"$prepareCallHierarchyItems",

			"$prepareDocumentPaste",

			"$prepareTypeHierarchy",

			"$prepareTypeHierarchyItems",

			"$provideAITextSearchResults",

			"$provideCallHierarchyIncomingCalls",

			"$provideCallHierarchyOutgoingCalls",

			"$provideCanonicalUri",

			"$provideCodeActions",

			"$provideCodeLenses",

			"$provideColorPresentations",

			"$provideCommentingRanges",

			"$provideCompletionItems",

			"$provideDeclaration",

			"$provideDefinition",

			"$provideDocumentColors",

			"$provideDocumentFormattingEdits",

			"$provideDocumentHighlights",

			"$provideDocumentLinks",

			"$provideDocumentOnDropEdits",

			"$provideDocumentRangeFormattingEdits",

			"$provideDocumentRangeSemanticTokens",

			"$provideDocumentRangesFormattingEdits",

			"$provideDocumentSemanticTokens",

			"$provideDocumentSymbols",

			"$provideEvaluatableExpression",

			"$provideFileDecoration",

			"$provideFileSearchResults",

			"$provideFoldingRanges",

			"$provideHover",

			"$provideImplementation",

			"$provideInlayHints",

			"$provideInlineCompletions",

			"$provideInlineValues",

			"$provideKernelSourceActions",

			"$provideLinkedEditingRanges",

			"$provideLinks",

			"$provideMultiDocumentHighlights",

			"$provideNewSymbolNames",

			"$provideOnTypeFormattingEdits",

			"$providePasteEdits",

			"$provideReferences",

			"$provideRenameEdits",

			"$provideSelectionRanges",

			"$provideShare",

			"$provideSignatureHelp",

			"$provideStructuralDiff",

			"$provideTerminalCompletions",

			"$provideTerminalQuickFixes",

			"$provideTextDocumentContent",

			"$provideTextSearchResults",

			"$provideTreeChildren",

			"$provideTypeDefinition",

			"$provideTypeHierarchySubtypes",

			"$provideTypeHierarchySupertypes",

			"$provideVariables",

			"$provideWorkspaceSymbols",

			"$readProfile",

			"$registerDynamicAuthProvider",

			"$registerXaaAuthProvider",

			"$removeSession",

			"$resolveCodeAction",

			"$resolveCodeLens",

			"$resolveCompletionItem",

			"$resolveCustomTextEditorNavigation",

			"$resolveDocumentLink",

			"$resolveDropEdit",

			"$resolveInlayHint",

			"$resolveMcpLaunch",

			"$resolveMcpPolicyVariables",

			"$resolvePasteEdit",

			"$resolveRenameLocation",

			"$resolveTask",

			"$resolveVariables",

			"$resolveWorkspaceSymbol",

			"$restoreCustomTextEditorViewState",

			"$revealCustomEditorOutlineSymbol",

			"$revealCustomTextEditorRange",

			"$saveNotebook",

			"$saveProfile",

			"$searchInNotebooks",

			"$setActiveComment",

			"$startExtensionTerminal",

			"$startSearch",

			"$substituteVariables",

			"$supportsAutomaticNewSymbolNamesTriggerKind",

			"$test_down",

			"$test_latency",

			"$test_up",

			"$toggleReaction",

			"$updateCommentThread",

			"$updateCommentThreadTemplate",

			"$waitForInitialCollectionProviders",

			"ExtHostAiEmbeddingVector$provideAiEmbeddingVector",

			"ExtHostAiRelatedInformation$provideAiRelatedInformation",

			"ExtHostAiSettingsSearch$startSearch",

			"ExtHostAuthentication$createSession",

			"ExtHostAuthentication$createSessionFromChallenges",

			"ExtHostAuthentication$getAccounts",

			"ExtHostAuthentication$getSession",

			"ExtHostAuthentication$getSessions",

			"ExtHostAuthentication$getSessionsFromChallenges",

			"ExtHostAuthentication$registerDynamicAuthProvider",

			"ExtHostAuthentication$registerXaaAuthProvider",

			"ExtHostAuthentication$removeSession",

			"ExtHostChatAgents2$invokeAgent",

			"ExtHostChatAgents2$provideChatSummary",

			"ExtHostChatAgents2$provideChatTitle",

			"ExtHostChatAgents2$provideFollowups",

			"ExtHostChatAgents2$providePromptFiles",

			"ExtHostChatProvider$isFileIgnored",

			"ExtHostChatProvider$provideLanguageModelChatInfo",

			"ExtHostChatProvider$providePromptFiles",

			"ExtHostChatProvider$provideTokenLength",

			"ExtHostChatProvider$startChatRequest",

			"ExtHostChatSkills$invokeTool",

			"ExtHostCommands$ExecuteContributedCommand",

			"ExtHostComments$createCommentThreadTemplate",

			"ExtHostComments$provideCommentingRanges",

			"ExtHostComments$setActiveComment",

			"ExtHostComments$toggleReaction",

			"ExtHostComments$updateCommentThread",

			"ExtHostComments$updateCommentThreadTemplate",

			"ExtHostCustomEditors$backup",

			"ExtHostCustomEditors$captureCustomTextEditorViewState",

			"ExtHostCustomEditors$createCustomDocument",

			"ExtHostCustomEditors$onSave",

			"ExtHostCustomEditors$onSaveAs",

			"ExtHostCustomEditors$onSaveCustomDocument",

			"ExtHostCustomEditors$redo",

			"ExtHostCustomEditors$resolveCustomEditorInlineDiff",

			"ExtHostCustomEditors$resolveCustomEditorOutline",

			"ExtHostCustomEditors$resolveCustomEditorSideBySideDiff",

			"ExtHostCustomEditors$resolveCustomTextEditorNavigation",

			"ExtHostCustomEditors$restoreCustomTextEditorViewState",

			"ExtHostCustomEditors$revealCustomEditorOutlineSymbol",

			"ExtHostCustomEditors$revealCustomTextEditorRange",

			"ExtHostCustomEditors$revert",

			"ExtHostCustomEditors$undo",

			"ExtHostDataChannels$createLinkPresentationWatcher",

			"ExtHostDebug$createDebugAdapterDescriptor",

			"ExtHostDebug$provideDebugConfigurations",

			"ExtHostDebug$resolveDebugConfiguration",

			"ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables",

			"ExtHostDebug$sendDAPRequest",

			"ExtHostDebug$startDASession",

			"ExtHostDebug$stopDASession",

			"ExtHostDebug$substituteVariables",

			"ExtHostDebugService$acceptDebugSessionStarted",

			"ExtHostDebugService$acceptDebugSessionTerminated",

			"ExtHostDebugService$acceptStackFrameFocus",

			"ExtHostDebugService$editVisualizerTreeItem",

			"ExtHostDebugService$getVisualizerTreeItem",

			"ExtHostDebugService$getVisualizerTreeItemChildren",

			"ExtHostDebugService$provideDebugAdapter",

			"ExtHostDebugService$provideDebugConfigurations",

			"ExtHostDebugService$provideDebugVisualizers",

			"ExtHostDebugService$resolveDebugConfiguration",

			"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

			"ExtHostDebugService$resolveDebugVisualizer",

			"ExtHostDebugService$sendDAMessage",

			"ExtHostDebugService$startDASession",

			"ExtHostDebugService$stopDASession",

			"ExtHostDebugService$substituteVariables",

			"ExtHostDocumentContentProviders$provideTextDocumentContent",

			"ExtHostEmbeddings$provideEmbeddings",

			"ExtHostFileSystemEventService$onWillRunFileOperation",

			"ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind",

			"ExtHostLanguageModelTools$countTokensForInvocation",

			"ExtHostLanguageModelTools$handleToolStream",

			"ExtHostLanguageModelTools$invokeTool",

			"ExtHostLanguageModelTools$prepareToolInvocation",

			"ExtHostMcp$expandEnvironmentVariables",

			"ExtHostMcp$resolveMcpLaunch",

			"ExtHostMcp$resolveMcpPolicyVariables",

			"ExtHostMcp$substituteVariables",

			"ExtHostMcp$waitForInitialCollectionProviders",

			"ExtHostNotebook$dataToNotebook",

			"ExtHostNotebook$notebookToData",

			"ExtHostNotebook$provideNotebookCellStatusBarItems",

			"ExtHostNotebook$saveNotebook",

			"ExtHostNotebook$searchInNotebooks",

			"ExtHostNotebookKernels$cancelCells",

			"ExtHostNotebookKernels$executeCells",

			"ExtHostNotebookKernels$provideKernelSourceActions",

			"ExtHostNotebookKernels$provideVariables",

			"ExtHostProfileContentHandlers$readProfile",

			"ExtHostProfileContentHandlers$saveProfile",

			"ExtHostQuickDiff$provideOriginalResource",

			"ExtHostSCM$executeResourceCommand",

			"ExtHostSCM$provideHistoryItemChanges",

			"ExtHostSCM$provideHistoryItemRefs",

			"ExtHostSCM$provideOriginalResource",

			"ExtHostSCM$provideSecondaryOriginalResource",

			"ExtHostSCM$resolveHistoryItem",

			"ExtHostSCM$resolveHistoryItemChangeRangeChatContext",

			"ExtHostSCM$resolveHistoryItemChatContext",

			"ExtHostSCM$resolveHistoryItemRefsCommonAncestor",

			"ExtHostShare$provideShare",

			"ExtHostStatusBar$ProvideStatusbarTooltip",

			"ExtHostTask$executeTask",

			"ExtHostTask$fetchTasks",

			"ExtHostTask$findExecutable",

			"ExtHostTask$getTaskExecution",

			"ExtHostTask$jsonTasksSupported",

			"ExtHostTask$provideTasks",

			"ExtHostTask$resolveTask",

			"ExtHostTask$resolveVariables",

			"ExtHostTask$terminateTask",

			"ExtHostTaskService$executeTask",

			"ExtHostTaskService$fetchTasks",

			"ExtHostTaskService$findExecutable",

			"ExtHostTaskService$getTaskExecution",

			"ExtHostTaskService$jsonTasksSupported",

			"ExtHostTaskService$resolveTask",

			"ExtHostTaskService$resolveVariables",

			"ExtHostTaskService$terminateTask",

			"ExtHostTerminalService$acceptProcessRequestLatency",

			"ExtHostTerminalService$createContributedProfileTerminal",

			"ExtHostTerminalService$provideLinks",

			"ExtHostTerminalService$provideTerminalCompletions",

			"ExtHostTerminalService$provideTerminalQuickFixes",

			"ExtHostTerminalService$startExtensionTerminal",

			"ExtHostTesting$executeTestFollowup",

			"ExtHostTesting$getCoverageDetails",

			"ExtHostTesting$getTestsRelatedToCode",

			"ExtHostTesting$provideTestFollowups",

			"ExtHostTesting$runControllerTests",

			"ExtHostTesting$runTests",

			"ExtHostTreeView$getChildren",

			"ExtHostTreeView$getTreeItem",

			"ExtHostTreeViews$hasResolve",

			"ExtHostTunnelService$applyCandidateFilter",

			"ExtHostTunnelService$forwardPort",

			"ExtHostTunnelService$providePortAttributes",

			"ExtHostUriOpeners$canOpenUri",

			"ExtHostUriOpeners$openUri",

			"ExtHostWebviewPanels$deserializeWebviewPanel",

			"ExtHostWorkspace$getEditSessionIdentifier",

			"ExtHostWorkspace$onWillCreateEditSessionIdentity",

			"ExtHostWorkspace$provideCanonicalUri",

			"ExtHostWorkspace$provideEditSessionIdentityMatch",

			"comments.createCommentThreadTemplate",

			"comments.provideCommentingRanges",

			"comments.setActiveComment",

			"comments.toggleReaction",

			"comments.updateCommentThread",

			"comments.updateCommentThreadTemplate",

			"debug.focusStackFrame",

			"decorations.provide",

			"fs.acceptProviderInfos",

			"fs.close",

			"fs.copy",

			"fs.delete",

			"fs.mkdir",

			"fs.open",

			"fs.read",

			"fs.readFile",

			"fs.readdir",

			"fs.rename",

			"fs.stat",

			"fs.unwatch",

			"fs.watch",

			"fs.write",

			"fs.writeFile",

			"notebook.cancelCells",

			"notebook.dataToNotebook",

			"notebook.executeCells",

			"notebook.notebookToData",

			"notebook.provideKernelSourceActions",

			"notebook.provideNotebookCellStatusBarItems",

			"notebook.provideVariables",

			"notebook.saveNotebook",

			"notebook.searchInNotebooks",

			"profileContent.readProfile",

			"profileContent.saveProfile",

			"quickDiff.provideOriginalResource",

			"quickInput.poll",

			"quickInput.resolveInput",

			"quickInput.resolveShow",

			"quickInput.validate",

			"scm.provideArtifactGroups",

			"scm.provideArtifacts",

			"scm.provideHistoryItemChanges",

			"scm.provideHistoryItemRefs",

			"scm.provideHistoryItems",

			"scm.provideOriginalResource",

			"scm.provideSecondaryOriginalResource",

			"scm.resolveHistoryItem",

			"scm.resolveHistoryItemChangeRangeChatContext",

			"scm.resolveHistoryItemChatContext",

			"scm.resolveHistoryItemRefsCommonAncestor",

			"scm.validateInput",

			"search.clearCache",

			"search.enableExtensionHostSearch",

			"search.getAIName",

			"search.provideAITextSearchResults",

			"search.provideFileSearchResults",

			"search.provideTextSearchResults",

			"test.configureRunProfile",

			"test.executeTestFollowup",

			"test.expandTest",

			"test.getCoverageDetails",

			"test.getRelatedCode",

			"test.getTestsRelatedToCode",

			"test.poll",

			"test.provideTestFollowups",

			"test.refreshTests",

			"test.runTests",

			"test.startContinuousRun",

			"test.syncTests",

			"tree.handleDrag",

			"tree.handleDrop",

			"tunnel.forwardPort",

			"uri.handle",

			"webview.deserialize",

			"webview.resolveView",
		]);

		expect(
			Object.keys(ReverseRegistry.Notifications).length,

			"notification keys",
		).toBe(349);

		expect(
			Object.keys(ReverseRegistry.Requests).length,

			"request keys",
		).toBe(345);

		expect(
			new Set([
				...Object.keys(ReverseRegistry.Notifications),

				...Object.keys(ReverseRegistry.Requests),
			]).size,

			"distinct reverse keys",
		).toBe(690);

		expect(
			ShapeOf(ReverseNotifications["webview.message"], {}),

			"webview.message shape",
		).toBe("ExtHostWebviews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.message"], {}),

			"webview.message method",
		).toBe("$onMessage");

		expect(
			ShapeOf(ReverseNotifications["webview.dispose"], {
				handle: "panel-1",
			}),
		).toBe("ExtHostWebviewPanels");

		expect(
			RouteProxyOf(ReverseNotifications["webview.dispose"], {
				handle: "panel-1",
			}),
		).toBe("$onDidDisposeWebviewPanel");

		expect(
			ShapeOf(ReverseNotifications["webview.dispose"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.dispose"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("$disposeWebviewView");

		expect(
			ShapeOf(ReverseNotifications["webview.viewState"], {
				handle: "panel-1",
			}),
		).toBe("ExtHostWebviewPanels");

		expect(
			RouteProxyOf(ReverseNotifications["webview.viewState"], {
				handle: "panel-1",
			}),
		).toBe("$onDidChangeWebviewPanelViewStates");

		expect(
			ShapeOf(ReverseNotifications["webview.viewState"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.viewState"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("$onDidChangeWebviewViewVisibility");

		expect(
			ShapeOf(ReverseRequests["webview.resolveView"], {}),

			"webview.resolveView shape",
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseRequests["webview.resolveView"], {}),

			"webview.resolveView method",
		).toBe("$resolveWebviewView");

		expect(
			ShapeOf(ReverseNotifications["progress.cancel"], {}),

			"progress.cancel shape",
		).toBe("ExtHostProgress");

		expect(
			RouteProxyOf(ReverseNotifications["progress.cancel"], {}),

			"progress.cancel method",
		).toBe("$acceptProgressCanceled");

		expect(ShapeOf(ReverseNotifications["configuration.changed"], {})).toBe(
			"ExtHostConfiguration",
		);

		expect(
			RouteProxyOf(ReverseNotifications["configuration.changed"], {}),
		).toBe("$acceptConfigurationChanged");

		expect(ShapeOf(ReverseNotifications["configuration.change"], {})).toBe(
			"ExtHostConfiguration",
		);

		expect(
			RouteProxyOf(ReverseNotifications["configuration.change"], {}),
		).toBe("$acceptConfigurationChanged");

		expect(
			ShapeOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
		).toBe("ExtHostWorkspace");

		expect(
			RouteProxyOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
		).toBe("$acceptWorkspaceData");

		expect(ShapeOf(ReverseRequests["$activateByEvent"], {})).toBe(
			"ExtHostExtensionService",
		);

		expect(RouteProxyOf(ReverseRequests["$activateByEvent"], {})).toBe(
			"$activateByEvent",
		);

		expect(ShapeOf(ReverseRequests["$deltaExtensions"], {})).toBe(
			"ExtHostExtensionService",
		);

		expect(RouteProxyOf(ReverseRequests["$deltaExtensions"], {})).toBe(
			"$deltaExtensions",
		);

		expect(
			ShapeOf(ReverseNotifications["tree.releaseDragOperation"], {}),
		).toBe("ExtHostTreeViews");

		expect(
			RouteProxyOf(ReverseNotifications["tree.releaseDragOperation"], {}),
		).toBe("$releaseDragOperation");

		expect(ShapeOf(ReverseRequests["tree.handleDrag"], {})).toBe(
			"ExtHostTreeViews",
		);

		expect(RouteProxyOf(ReverseRequests["tree.handleDrag"], {})).toBe(
			"$handleDrag",
		);

		expect(ShapeOf(ReverseRequests["tree.handleDrop"], {})).toBe(
			"ExtHostTreeViews",
		);

		expect(RouteProxyOf(ReverseRequests["tree.handleDrop"], {})).toBe(
			"$handleDrop",
		);

		expect(
			ShapeOf(ReverseRequests["scm.provideOriginalResource"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.provideOriginalResource"], {}),
		).toBe("$provideOriginalResource");

		expect(ShapeOf(ReverseRequests["scm.provideHistoryItems"], {})).toBe(
			"ExtHostSCM",
		);

		expect(
			RouteProxyOf(ReverseRequests["scm.provideHistoryItems"], {}),
		).toBe("$provideHistoryItems");

		expect(ShapeOf(ReverseRequests["scm.provideArtifactGroups"], {})).toBe(
			"ExtHostSCM",
		);

		expect(
			RouteProxyOf(ReverseRequests["scm.provideArtifactGroups"], {}),
		).toBe("$provideArtifactGroups");

		expect(ShapeOf(ReverseRequests["scm.provideArtifacts"], {})).toBe(
			"ExtHostSCM",
		);

		expect(RouteProxyOf(ReverseRequests["scm.provideArtifacts"], {})).toBe(
			"$provideArtifacts",
		);

		expect(ShapeOf(ReverseRequests["scm.validateInput"], {})).toBe(
			"ExtHostSCM",
		);

		expect(RouteProxyOf(ReverseRequests["scm.validateInput"], {})).toBe(
			"$validateInput",
		);

		expect(ShapeOf(ReverseRequests["webview.deserialize"], {})).toBe(
			"ExtHostWebviewPanels",
		);

		expect(RouteProxyOf(ReverseRequests["webview.deserialize"], {})).toBe(
			"$deserializeWebviewPanel",
		);

		expect(
			ShapeOf(
				ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],

				{},
			),
		).toBe("ExtHostCustomEditors");

		expect(
			RouteProxyOf(
				ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],

				{},
			),
		).toBe("$onSave");

		expect(
			ShapeOf(
				ReverseNotifications[
					"ExtHostCustomEditors$resolveCustomEditor"
				],

				{},
			),
		).toBe("ExtHostCustomEditors");

		expect(
			RouteProxyOf(
				ReverseNotifications[
					"ExtHostCustomEditors$resolveCustomEditor"
				],

				{},
			),
		).toBe("$resolveCustomEditor");

		expect(ShapeOf(ReverseRequests["debug.focusStackFrame"], {})).toBe(
			"ExtHostDebugService",
		);

		expect(RouteProxyOf(ReverseRequests["debug.focusStackFrame"], {})).toBe(
			"$acceptStackFrameFocus",
		);
	});

	it("language-feature routes rebuild Mountain's argument arrays", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		for (const Path of [
			"/a.ts",

			"/b.ts",

			"/c.ts",

			"/d.ts",

			"/f.ts",

			"/g.ts",

			"/h.ts",

			"/i.ts",
		]) {
			MarkRelayedDocumentAdded({ path: Path, scheme: "file" });
		}

		expect(
			await Reverse.Request(
				"$provideHover",

				JSON.stringify([
					5,

					{ $mid: 1, external: "file:///a.ts" },

					{ column: 3, lineNumber: 2 },
				]),
			),
		).toBe("null");

		await Reverse.Request(
			"$provideDocumentColors",

			JSON.stringify([7, { $mid: 1, external: "file:///b.ts" }]),
		);

		await Reverse.Request(
			"$provideCodeActions",

			JSON.stringify([
				3,

				{ $mid: 1, external: "file:///c.ts" },

				{
					endColumn: 5,

					endLineNumber: 2,

					startColumn: 1,

					startLineNumber: 2,
				},

				{ diagnostics: [] },
			]),
		);

		await Reverse.Request(
			"$prepareCallHierarchyItems",

			JSON.stringify([
				9,

				{ $mid: 1, external: "file:///d.ts" },

				{ Character: 4, Line: 2 },
			]),
		);

		await Reverse.Request(
			"$provideFoldingRanges",

			JSON.stringify([4, { $mid: 1, external: "file:///f.ts" }]),
		);

		await Reverse.Request(
			"$provideInlineCompletions",

			JSON.stringify([
				6,

				{ $mid: 1, external: "file:///g.ts" },

				{ character: 2, line: 1 },

				{ triggerKind: 1 },
			]),
		);

		await Reverse.Request(
			"$prepareCallHierarchy",

			JSON.stringify([
				10,

				{ $mid: 1, external: "file:///h.ts" },

				{ column: 5, lineNumber: 3 },
			]),
		);

		await Reverse.Request(
			"$prepareTypeHierarchy",

			JSON.stringify([
				11,

				{ $mid: 1, external: "file:///i.ts" },

				{ column: 6, lineNumber: 4 },
			]),
		);

		const URI = (Path: string) => ({
			authority: "",

			fragment: "",

			path: Path,

			query: "",

			scheme: "file",
		});

		const Calls = RPC.Calls;

		expect(Calls[0]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[0]!.Method).toBe("$provideHover");

		expect(Calls[0]!.Args.slice(0, 3)).toEqual([
			5,

			URI("/a.ts"),

			{ column: 3, lineNumber: 2 },
		]);

		expect(Calls[0]!.Args[3]).toBeUndefined();

		expect(Calls[0]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[1]!.Method).toBe("$provideDocumentColors");

		expect(Calls[1]!.Args).toEqual([
			7,

			URI("/b.ts"),

			CancellationTokenStub,
		]);

		expect(Calls[2]!.Method).toBe("$provideCodeActions");

		expect(Calls[2]!.Args.slice(0, 4)).toEqual([
			3,

			URI("/c.ts"),

			{
				endColumn: 5,

				endLineNumber: 2,

				startColumn: 1,

				startLineNumber: 2,
			},

			{ diagnostics: [] },
		]);

		expect(Calls[2]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[3]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[3]!.Method).toBe("$prepareCallHierarchy");

		expect(Calls[3]!.Args).toEqual([
			9,

			URI("/d.ts"),

			{ column: 4, lineNumber: 2 },

			CancellationTokenStub,
		]);

		expect(Calls[4]!.Method).toBe("$provideFoldingRanges");

		expect(Calls[4]!.Args).toEqual([
			4,

			URI("/f.ts"),

			{},

			CancellationTokenStub,
		]);

		expect(Calls[5]!.Method).toBe("$provideInlineCompletions");

		expect(Calls[5]!.Args.slice(0, 4)).toEqual([
			6,

			URI("/g.ts"),

			{ column: 2, lineNumber: 1 },

			{ triggerKind: 1 },
		]);

		expect(Calls[5]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[6]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[6]!.Method).toBe("$prepareCallHierarchy");

		expect(Calls[6]!.Args).toEqual([
			10,

			URI("/h.ts"),

			{ column: 5, lineNumber: 3 },

			CancellationTokenStub,
		]);

		expect(Calls[7]!.Method).toBe("$prepareTypeHierarchy");

		expect(Calls[7]!.Args).toEqual([
			11,

			URI("/i.ts"),

			{ column: 6, lineNumber: 4 },

			CancellationTokenStub,
		]);
	});

	it("language-feature completion routes forward trigger context, position and cancellation", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

		expect(
			await Reverse.Request(
				"$provideCompletionItems",

				JSON.stringify([
					8,

					{ $mid: 1, external: "file:///a.ts" },

					{ column: 10, lineNumber: 14 },

					{ triggerCharacter: ".", triggerKind: 1 },

					null,
				]),
			),
		).toBe("null");

		await Reverse.Request(
			"$resolveCompletionItem",

			JSON.stringify([8, [12, 0]]),
		);

		await Reverse.Request(
			"$provideWorkspaceSymbols",

			JSON.stringify([9, "fibonacci"]),
		);

		const Calls = RPC.Calls;

		expect(Calls).toHaveLength(3);

		expect(Calls[0]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[0]!.Method).toBe("$provideCompletionItems");

		expect(Calls[0]!.Args.slice(0, 4)).toEqual([
			8,

			{
				authority: "",

				fragment: "",

				path: "/a.ts",

				query: "",

				scheme: "file",
			},

			{ column: 10, lineNumber: 14 },

			{ triggerCharacter: ".", triggerKind: 1 },
		]);

		expect(Calls[0]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[0]!.Args).toHaveLength(5);

		expect(Calls[1]!.Method).toBe("$resolveCompletionItem");

		expect(Calls[1]!.Args).toEqual([8, [12, 0], CancellationTokenStub]);

		expect(Calls[2]!.Method).toBe("$provideWorkspaceSymbols");

		expect(Calls[2]!.Args).toEqual([9, "fibonacci", CancellationTokenStub]);
	});

	it("language-feature semantic-token routes decode VSBuffer replies", async () => {
		const Calls: Call[] = [];

		const Full = new Uint32Array([5, 1, 3, 11, 22, 33]);

		const Range = new Uint32Array([0, 1, 2, 7, 8]);

		const Reverse = CreateReverse(
			{
				getProxy: () => ({
					$provideDocumentRangeSemanticTokens: async (
						...Args: any[]
					) => {
						Calls.push({
							Args,

							Method: "$provideDocumentRangeSemanticTokens",

							Shape: "ExtHostLanguageFeatures",
						});

						return { buffer: new Uint8Array(Range.buffer) };
					},

					$provideDocumentSemanticTokens: async (...Args: any[]) => {
						Calls.push({
							Args,

							Method: "$provideDocumentSemanticTokens",

							Shape: "ExtHostLanguageFeatures",
						});

						return { buffer: new Uint8Array(Full.buffer) };
					},
				}),
			},

			ExtHostContext,
		);

		const FullResult = await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }]),
		);

		expect(JSON.parse(FullResult)).toEqual({
			data: [11, 22, 33],

			id: 5,

			type: "full",
		});

		expect(Calls[0]!.Args[2]).toBe(0);

		expect(Calls[0]!.Args[3]).toBe(CancellationTokenStub);

		const RangeResult = await Reverse.Request(
			"$provideDocumentRangeSemanticTokens",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///s.ts" },

				{
					endColumn: 2,

					endLineNumber: 1,

					startColumn: 1,

					startLineNumber: 1,
				},
			]),
		);

		expect(JSON.parse(RangeResult)).toEqual({
			data: [7, 8],

			id: 0,

			type: "full",
		});

		expect(Calls[1]!.Args[2]).toEqual({
			endColumn: 2,

			endLineNumber: 1,

			startColumn: 1,

			startLineNumber: 1,
		});

		expect(Calls[1]!.Args[3]).toBe(CancellationTokenStub);
	});

	it("language-feature routes forward optional hover context and previous semantic result id", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

		MarkRelayedDocumentAdded({ path: "/s.ts", scheme: "file" });

		const Context = {
			verbosityRequest: {
				previousHover: { id: 7 },

				verbosityDelta: 1,
			},
		};

		await Reverse.Request(
			"$provideHover",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				{ column: 3, lineNumber: 2 },

				Context,
			]),
		);

		await Reverse.Request(
			"$provideHover",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				{ column: 3, lineNumber: 2 },
			]),
		);

		await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }, 42]),
		);

		await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }]),
		);

		await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///s.ts" },

				{ previousResultId: 9 },
			]),
		);

		const Calls = RPC.Calls;

		expect(Calls[0]!.Method).toBe("$provideHover");

		expect(Calls[0]!.Args[3]).toEqual(Context);

		expect(Calls[1]!.Args[3]).toBeUndefined();

		expect(Calls[2]!.Method).toBe("$provideDocumentSemanticTokens");

		expect(Calls[2]!.Args[2]).toBe(42);

		expect(Calls[3]!.Args[2]).toBe(0);

		expect(Calls[4]!.Args[2]).toBe(9);

		for (const Call of Calls) {
			expect(Call.Args[Call.Args.length - 1]).toBe(CancellationTokenStub);
		}
	});

	it("coerces threaded semantic-token previous result ids to adapter integers", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		for (const Value of ["42", "5:7", "abc", "", -1]) {
			await Reverse.Request(
				"$provideDocumentSemanticTokens",

				JSON.stringify([
					5,

					{ $mid: 1, external: "file:///s.ts" },

					Value,
				]),
			);
		}

		const Calls = RPC.Calls;

		expect(Calls).toHaveLength(5);

		expect(Calls[0]!.Method).toBe("$provideDocumentSemanticTokens");

		expect(Calls[0]!.Args[2]).toBe(42);

		expect(Calls[1]!.Args[2]).toBe(7);

		expect(Calls[2]!.Args[2]).toBe(0);

		expect(Calls[3]!.Args[2]).toBe(0);

		expect(Calls[4]!.Args[2]).toBe(0);

		for (const Call of Calls) {
			expect(Call.Args[3]).toBe(CancellationTokenStub);
		}
	});

	it("language-feature file decoration batches and unwraps the reply", async () => {
		const Calls: Call[] = [];

		MarkRelayedDocumentAdded({ path: "/e.ts", scheme: "file" });

		const Result = await CreateReverse(
			{
				getProxy: () => ({
					$provideDecorations: async (...Args: any[]) => {
						Calls.push({
							Args,

							Method: "$provideDecorations",

							Shape: "ExtHostDecorations",
						});

						return { "0": [true, "tip", "M", "#fff"] };
					},
				}),
			},

			ExtHostContext,
		).Request(
			"$provideFileDecoration",

			JSON.stringify([4, { $mid: 1, external: "file:///e.ts" }]),
		);

		expect(JSON.parse(Result)).toEqual({
			badge: "M",

			color: "#fff",

			propagate: true,

			tooltip: "tip",
		});

		expect(Calls[0]!.Shape).toBe("ExtHostDecorations");

		expect(Calls[0]!.Method).toBe("$provideDecorations");

		expect(Calls[0]!.Args).toEqual([
			4,

			[
				{
					id: "0",

					uri: {
						authority: "",

						fragment: "",

						path: "/e.ts",

						query: "",

						scheme: "file",
					},
				},
			],

			CancellationTokenStub,
		]);
	});

	it("language-feature routes reject non-array payloads and missing fields", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Request("$provideHover", JSON.stringify({ handle: 1 })),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidArguments:$provideHover",
		});

		await expect(
			Reverse.Request("$provideDocumentColors", JSON.stringify([])),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:$provideDocumentColors",
		});

		await expect(
			Reverse.Request("$provideDocumentColors", JSON.stringify([1])),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingURI:$provideDocumentColors",
		});
	});

	it("webview.message serializes the message and calls ExtHostWebviews.$onMessage", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.message",

			JSON.stringify({
				handle: "panel-1",

				message: { type: "ready", value: 3 },
			}),
		);

		await Reverse.Notification(
			"webview.message",

			JSON.stringify({
				handle: "view-1",

				message: "hello",

				viewId: "land.view",
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: ["panel-1", '{"type":"ready","value":3}', { value: [] }],

				Method: "$onMessage",

				Shape: "ExtHostWebviews",
			},

			{
				Args: ["view-1", '"hello"', { value: [] }],

				Method: "$onMessage",

				Shape: "ExtHostWebviews",
			},
		]);
	});

	it("webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView with a cancellation stub", async () => {
		const RPC = FakeRPC();

		expect(
			await CreateReverse(RPC, ExtHostContext).Request(
				"webview.resolveView",

				JSON.stringify({ handle: "view-1", viewId: "land.view" }),
			),
		).toBe("null");

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostWebviewViews");

		expect(Call.Method).toBe("$resolveWebviewView");

		expect(Call.Args.slice(0, 4)).toEqual([
			"view-1",

			"land.view",

			"",

			undefined,
		]);

		expect(Call.Args[4]).toBe(CancellationTokenStub);

		expect(Call.Args[4].isCancellationRequested).toBe(false);

		expect(typeof Call.Args[4].onCancellationRequested).toBe("function");
	});

	it("webview.viewState for panels builds the handle map and converts viewColumn", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"webview.viewState",

			JSON.stringify({
				active: true,

				handle: "panel-1",

				viewColumn: 1,

				visible: true,
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: [
					{
						"panel-1": { active: true, position: 0, visible: true },
					},
				],

				Method: "$onDidChangeWebviewPanelViewStates",

				Shape: "ExtHostWebviewPanels",
			},
		]);
	});

	it("webview.viewState for a view waits for webview.resolveView", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.viewState",

			JSON.stringify({
				handle: "view-1",

				viewId: "land.view",

				visible: false,
			}),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostWebviewViews.$resolveWebviewView",

				"ExtHostWebviewViews.$onDidChangeWebviewViewVisibility",
			],
		);

		expect(RPC.Calls[1]?.Args).toEqual(["view-1", false]);

		await Reverse.Notification(
			"webview.viewState",

			JSON.stringify({
				handle: "view-1",

				viewId: "land.view",

				visible: true,
			}),
		);

		expect(RPC.Calls[2]?.Method).toBe("$onDidChangeWebviewViewVisibility");

		expect(RPC.Calls[2]?.Args).toEqual(["view-1", true]);
	});

	it("webview.dispose routes panels and views to their own dispose methods", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "panel-1" }),
		);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostWebviewPanels.$onDidDisposeWebviewPanel",

				"ExtHostWebviewViews.$resolveWebviewView",

				"ExtHostWebviewViews.$disposeWebviewView",
			],
		);
	});

	it("webview.dispose before resolve disposes after resolve", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls.map((Call) => Call.Method)).toEqual([
			"$resolveWebviewView",

			"$disposeWebviewView",
		]);
	});

	it("progress.cancel coerces Sky's stringified numeric handle", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"progress.cancel",

			JSON.stringify({ handle: "7" }),
		);

		await Reverse.Notification(
			"progress.cancel",

			JSON.stringify({ handle: 8 }),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: [7],

				Method: "$acceptProgressCanceled",

				Shape: "ExtHostProgress",
			},

			{
				Args: [8],

				Method: "$acceptProgressCanceled",

				Shape: "ExtHostProgress",
			},
		]);
	});

	it("configuration.changed applies the normalized configuration and change", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Configuration = {
			defaults: {
				contents: { editor: { fontSize: 14 } },

				keys: ["editor.fontSize"],

				overrides: [],
			},
		};

		const Change = {
			keys: ["editor.fontSize"],

			overrides: [["typescript", ["editor.tabSize"]]],
		};

		await Reverse.Notification(
			"configuration.changed",

			JSON.stringify({ change: Change, configuration: Configuration }),
		);

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostConfiguration");

		expect(Call.Method).toBe("$acceptConfigurationChanged");

		expect(Call.Args[1]).toEqual(Change);

		const Data = Call.Args[0];

		expect(Data.defaults.contents).toEqual({
			editor: { fontSize: 14 },
		});

		expect(Data.defaults.keys).toEqual(["editor.fontSize"]);

		for (const Scope of [
			"policy",

			"application",

			"userLocal",

			"userRemote",

			"workspace",
		]) {
			expect(Data[Scope]).toEqual({
				contents: {},

				keys: [],

				overrides: [],
			});
		}

		expect(Data.folders).toEqual([]);

		expect(Data.configurationScopes).toEqual([]);
	});

	it("configuration.change applies full payloads and acknowledges keys-only", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"configuration.change",

			JSON.stringify({
				affected: ["editor.fontSize"],

				keys: ["editor.fontSize"],
			}),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Notification(
			"configuration.change",

			JSON.stringify({
				configuration: {
					workspace: {
						contents: { "editor.tabSize": 4 },

						keys: ["editor.tabSize"],

						overrides: [],
					},
				},

				keys: ["editor.tabSize"],
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostConfiguration");

		expect(RPC.Calls[0]!.Method).toBe("$acceptConfigurationChanged");

		expect(RPC.Calls[0]!.Args[0].workspace.contents).toEqual({
			"editor.tabSize": 4,
		});

		expect(RPC.Calls[0]!.Args[1]).toEqual({
			keys: ["editor.tabSize"],

			overrides: [],
		});
	});

	it("configuration.changed without data or cache is an explicit error", async () => {
		await expect(
			CreateReverse(FakeRPC(), ExtHostContext).Notification(
				"configuration.changed",

				JSON.stringify({
					change: { keys: ["editor.fontSize"], overrides: [] },
				}),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingConfiguration:configuration.changed",
		});
	});

	it("configuration.changed never falls back to a cached snapshot when payload data is missing", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"configuration.changed",

			JSON.stringify({
				change: { keys: ["css.lint.emptyRules"], overrides: [] },

				configuration: {
					defaults: {
						contents: { css: { lint: { emptyRules: "warning" } } },

						keys: ["css.lint.emptyRules"],

						overrides: [],
					},
				},
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		await expect(
			Reverse.Notification(
				"configuration.changed",

				JSON.stringify({
					change: { keys: ["css.lint.emptyRules"], overrides: [] },
				}),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingConfiguration:configuration.changed",
		});

		expect(RPC.Calls).toHaveLength(1);
	});

	it("configuration.changed forwards a changed CSS lint value and suppresses exact repeats", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Payload = (EmptyRules: string) =>
			JSON.stringify({
				change: { keys: ["css.lint.emptyRules"], overrides: [] },

				configuration: {
					defaults: {
						contents: { css: { lint: { emptyRules: EmptyRules } } },

						keys: ["css.lint.emptyRules"],

						overrides: [],
					},

					userLocal: {
						contents: { css: { lint: { emptyRules: EmptyRules } } },

						keys: ["css.lint.emptyRules"],

						overrides: [],
					},
				},
			});

		await Reverse.Notification("configuration.changed", Payload("warning"));

		await Reverse.Notification("configuration.changed", Payload("error"));

		await Reverse.Notification("configuration.changed", Payload("error"));

		expect(RPC.Calls).toHaveLength(2);

		expect(
			RPC.Calls[1]!.Args[0].defaults.contents.css.lint.emptyRules,
		).toBe("error");

		expect(
			RPC.Calls[1]!.Args[0].userLocal.contents.css.lint.emptyRules,
		).toBe("error");

		expect(RPC.Calls[1]!.Args[1]).toEqual({
			keys: ["css.lint.emptyRules"],

			overrides: [],
		});
	});

	it("$deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [{ index: 0, name: "a", uri: "file:///a" }],

				removed: [],

				workspace: {
					configuration: "file:///work/ws.code-workspace",

					folders: [{ index: 0, name: "a", uri: "file:///a" }],

					id: "ws-1",

					isUntitled: false,

					name: "Work",

					transient: false,
				},
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostWorkspace");

		expect(Call.Method).toBe("$acceptWorkspaceData");

		expect(Call.Args[1]).toBe(1);

		expect(Call.Args[0].id).toBe("ws-1");

		expect(Call.Args[0].configuration).toEqual({
			authority: "",

			fragment: "",

			path: "/work/ws.code-workspace",

			query: "",

			scheme: "file",
		});

		expect(Call.Args[0].folders[0].uri).toEqual({
			authority: "",

			fragment: "",

			path: "/a",

			query: "",

			scheme: "file",
		});
	});

	it("$deltaWorkSpaceFolders applies a workspace-less delta to the cached workspace", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [],

				removed: [],

				workspace: {
					configuration: null,

					folders: [
						{ index: 0, name: "a", uri: "file:///a" },

						{ index: 1, name: "b", uri: "file:///b" },
					],

					id: "ws-1",

					isUntitled: true,

					name: "Work",

					transient: false,
				},
			}),
		);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [{ index: 2, name: "c", uri: "file:///c" }],

				removed: [{ index: 0, name: "a", uri: "file:///a" }],
			}),
		);

		expect(RPC.Calls).toHaveLength(2);

		const Data = RPC.Calls[1]!.Args[0];

		expect(Data.id).toBe("ws-1");

		expect(Data.configuration).toBeNull();

		expect(Data.folders.map((Folder: any) => Folder.uri.path)).toEqual([
			"/b",

			"/c",
		]);

		expect(Data.folders.map((Folder: any) => Folder.index)).toEqual([0, 1]);
	});

	it("$deltaWorkSpaceFolders with workspace null sends null", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({ added: [], removed: [], workspace: null }),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Args).toEqual([null, 1]);
	});

	it("$deltaExtensions builds a vanilla delta and calls ExtHostExtensionService", async () => {
		const RPC = FakeRPC();

		expect(
			await CreateReverse(RPC, ExtHostContext).Request(
				"$deltaExtensions",

				JSON.stringify({
					toAdd: [
						{
							activationEvents: ["onStartup"],

							extensionLocation: {
								path: "/ext/alpha",

								scheme: "file",
							},

							identifier: { value: "acme.alpha" },
						},
					],

					toRemove: [
						{ activationEvents: [], identifier: "acme.old" },
					],
				}),
			),
		).toBe("null");

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostExtensionService");

		expect(Call.Method).toBe("$deltaExtensions");

		const Delta = Call.Args[0];

		expect(Delta.addActivationEvents).toEqual({
			"acme.alpha": ["onStartup"],
		});

		expect(Delta.myToAdd).toEqual([
			{ _lower: "acme.alpha", value: "acme.alpha" },
		]);

		expect(Delta.myToRemove).toEqual([
			{ _lower: "acme.old", value: "acme.old" },
		]);

		expect(Delta.toAdd[0].identifier).toEqual({
			_lower: "acme.alpha",

			value: "acme.alpha",
		});

		expect(Delta.toAdd[0].extensionLocation).toEqual({
			authority: "",

			fragment: "",

			path: "/ext/alpha",

			query: "",

			scheme: "file",
		});

		expect(Delta.toRemove).toHaveLength(1);

		expect(Delta.versionId).toBe(0);
	});

	it("$activateByEvent calls ExtHostExtensionService.$activateByEvent", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"$activateByEvent",

				JSON.stringify({ activationEvent: "onCommand:foo.bar" }),
			),
		).toBe("null");

		await Reverse.Request(
			"$activateByEvent",

			JSON.stringify({
				activationEvent: "onStartupFinished",

				activationKind: 1,
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: ["onCommand:foo.bar", 0],

				Method: "$activateByEvent",

				Shape: "ExtHostExtensionService",
			},

			{
				Args: ["onStartupFinished", 1],

				Method: "$activateByEvent",

				Shape: "ExtHostExtensionService",
			},
		]);

		await expect(
			Reverse.Request("$activateByEvent", JSON.stringify({})),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
		});
	});

	it("$activate calls ExtHostExtensionService.$activate with a normalized reason", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"$activate",

				JSON.stringify({
					extensionId: "publisher.ext",

					reason: {
						activationEvent: "onStartupFinished",

						startup: true,
					},
				}),
			),
		).toBe("null");

		await Reverse.Request("$activate", JSON.stringify("publisher.ext"));

		expect(RPC.Calls).toEqual([
			{
				Args: [
					"publisher.ext",

					{
						activationEvent: "onStartupFinished",

						extensionId: { value: "publisher.ext" },

						startup: true,
					},
				],

				Method: "$activate",

				Shape: "ExtHostExtensionService",
			},

			{
				Args: [
					"publisher.ext",

					{
						activationEvent: "*",

						extensionId: { value: "publisher.ext" },

						startup: false,
					},
				],

				Method: "$activate",

				Shape: "ExtHostExtensionService",
			},
		]);

		await expect(
			Reverse.Request("$activate", JSON.stringify({})),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingExtensionID:$activate",
		});
	});

	it("tree.handleDrag, tree.handleDrop and tree.releaseDragOperation call ExtHostTreeViews", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"tree.handleDrag",

				JSON.stringify({
					operationUUID: "op-1",

					sourceTreeItemHandles: ["a", "b"],

					sourceViewId: "view-1",
				}),
			),
		).toBe("null");

		expect(
			await Reverse.Request(
				"tree.handleDrop",

				JSON.stringify({
					destinationViewId: "view-2",

					operationUUID: "op-1",

					requestId: 5,

					sourceTreeItemHandles: ["a"],

					sourceViewId: "view-1",

					targetHandle: "t-1",

					treeDataTransfer: { items: [] },
				}),
			),
		).toBe("null");

		await Reverse.Notification(
			"tree.releaseDragOperation",

			JSON.stringify({ operationUUID: "op-1" }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[0]!.Method).toBe("$handleDrag");

		expect(RPC.Calls[0]!.Args.slice(0, 3)).toEqual([
			"view-1",

			["a", "b"],

			"op-1",
		]);

		expect(RPC.Calls[0]!.Args[3]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[1]!.Method).toBe("$handleDrop");

		expect(RPC.Calls[1]!.Args.slice(0, 4)).toEqual([
			"view-2",

			5,

			{ items: [] },

			"t-1",
		]);

		expect(RPC.Calls[1]!.Args[4]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Args.slice(5)).toEqual(["op-1", "view-1", ["a"]]);

		expect(RPC.Calls[2]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[2]!.Method).toBe("$releaseDragOperation");

		expect(RPC.Calls[2]!.Args).toEqual(["op-1"]);
	});

	it("scm.* routes call ExtHostSCM with normalized payloads", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"scm.provideOriginalResource",

				JSON.stringify({ handle: 7, uri: "file:///a" }),
			),
		).toBe("null");

		await Reverse.Request(
			"scm.provideHistoryItems",

			JSON.stringify({ handle: 7, options: { limit: 10 } }),
		);

		await Reverse.Request(
			"scm.provideArtifactGroups",

			JSON.stringify({ handle: 7 }),
		);

		await Reverse.Request(
			"scm.provideArtifacts",

			JSON.stringify({ group: "g1", handle: 7 }),
		);

		await Reverse.Request(
			"scm.validateInput",

			JSON.stringify({ cursorPosition: 3, handle: 7, value: "msg" }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostSCM");

		expect(RPC.Calls[0]!.Method).toBe("$provideOriginalResource");

		expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
			7,

			{
				authority: "",

				fragment: "",

				path: "/a",

				query: "",

				scheme: "file",
			},
		]);

		expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostSCM");

		expect(RPC.Calls[1]!.Method).toBe("$provideHistoryItems");

		expect(RPC.Calls[1]!.Args.slice(0, 2)).toEqual([7, { limit: 10 }]);

		expect(RPC.Calls[1]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[2]!.Method).toBe("$provideArtifactGroups");

		expect(RPC.Calls[2]!.Args[0]).toBe(7);

		expect(RPC.Calls[2]!.Args[1]).toBe(CancellationTokenStub);

		expect(RPC.Calls[3]!.Method).toBe("$provideArtifacts");

		expect(RPC.Calls[3]!.Args.slice(0, 2)).toEqual([7, "g1"]);

		expect(RPC.Calls[3]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[4]!.Method).toBe("$validateInput");

		expect(RPC.Calls[4]!.Args).toEqual([7, "msg", 3]);
	});

	it("scm.validateInput returns the ext host's validation tuple unchanged", async () => {
		expect(
			await CreateReverse(
				{
					getProxy: () => ({
						$validateInput: async () => [{ value: "bad" }, 2],
					}),
				},

				ExtHostContext,
			).Request(
				"scm.validateInput",

				JSON.stringify({ cursorPosition: 1, handle: 7, value: "x" }),
			),
		).toBe('[{"value":"bad"},2]');
	});

	it("language-feature and SCM history routes reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

		const URI = {
			authority: "",
			fragment: "",
			path: "/a.ts",
			query: "",
			scheme: "file",
		};

		await Reverse.Request(
			"$prepareDocumentPaste",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				[{ range: {} }],

				{ items: [] },
			]),
		);

		await Reverse.Request(
			"$provideColorPresentations",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				{ color: { red: 1 } },
			]),
		);

		await Reverse.Request(
			"$provideDocumentRangesFormattingEdits",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				[{ range: {} }],

				{ options: {} },
			]),
		);

		await Reverse.Request(
			"scm.provideHistoryItemChanges",

			JSON.stringify({ handle: 7, historyItemID: "h1" }),
		);

		await Reverse.Request(
			"scm.provideHistoryItemRefs",

			JSON.stringify({ handle: 7, historyItemRefs: ["r1"] }),
		);

		await Reverse.Request(
			"scm.resolveHistoryItem",

			JSON.stringify({ handle: 7, historyItemID: "h1" }),
		);

		await Reverse.Request(
			"scm.resolveHistoryItemChatContext",

			JSON.stringify({ handle: 7, historyItemID: "h1" }),
		);

		await Reverse.Request(
			"scm.resolveHistoryItemChangeRangeChatContext",

			JSON.stringify({ handle: 7, historyItemID: "h1", path: "a.ts" }),
		);

		await Reverse.Request(
			"ExtHostSCM$resolveHistoryItemRefsCommonAncestor",

			JSON.stringify({ handle: 7, historyItemRefs: ["r1"] }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostLanguageFeatures.$prepareDocumentPaste",

				"ExtHostLanguageFeatures.$provideColorPresentations",

				"ExtHostLanguageFeatures.$provideDocumentRangesFormattingEdits",

				"ExtHostSCM.$provideHistoryItemChanges",

				"ExtHostSCM.$provideHistoryItemRefs",

				"ExtHostSCM.$resolveHistoryItem",

				"ExtHostSCM.$resolveHistoryItemChatContext",

				"ExtHostSCM.$resolveHistoryItemChangeRangeChatContext",

				"ExtHostSCM.$resolveHistoryItemRefsCommonAncestor",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([
			5,

			URI,

			[{ range: {} }],

			{ items: [] },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			5,

			URI,

			{ color: { red: 1 } },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[2]!.Args).toEqual([
			5,

			URI,

			[{ range: {} }],

			{ options: {} },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[3]!.Args).toEqual([
			7,

			"h1",

			undefined,

			CancellationTokenStub,
		]);

		expect(RPC.Calls[4]!.Args).toEqual([7, ["r1"], CancellationTokenStub]);

		expect(RPC.Calls[5]!.Args).toEqual([7, "h1", CancellationTokenStub]);

		expect(RPC.Calls[6]!.Args).toEqual([7, "h1", CancellationTokenStub]);

		expect(RPC.Calls[7]!.Args).toEqual([
			7,

			"h1",

			undefined,

			"a.ts",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[8]!.Args).toEqual([7, ["r1"], CancellationTokenStub]);
	});

	it("webview.deserialize calls ExtHostWebviewPanels.$deserializeWebviewPanel", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const InitData = {
			active: true,

			panelOptions: { retainContextWhenHidden: true },

			state: { count: 2 },

			title: "Restored",

			webviewOptions: { enableScripts: true },
		};

		expect(
			await Reverse.Request(
				"webview.deserialize",

				JSON.stringify({
					handle: "panel-9",

					initData: InitData,

					position: 1,

					viewType: "land.view",
				}),
			),
		).toBe("null");

		expect(RPC.Calls).toEqual([
			{
				Args: ["panel-9", "land.view", InitData, 1],

				Method: "$deserializeWebviewPanel",

				Shape: "ExtHostWebviewPanels",
			},
		]);

		await Reverse.Request(
			"webview.deserialize",

			JSON.stringify({ handle: "panel-10", viewType: "land.view" }),
		);

		expect(RPC.Calls[1]!.Args).toEqual([
			"panel-10",

			"land.view",

			{
				active: false,

				panelOptions: {},

				title: "",

				webviewOptions: {},
			},

			0,
		]);
	});

	it("custom-editor legacy shims map to ExtHostCustomEditors.$onSave and $resolveCustomEditor", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Resource = {
			authority: "",

			fragment: "",

			path: "/a.txt",

			query: "",

			scheme: "file",
		};

		expect(
			await Reverse.Request(
				"ExtHostCustomEditors$onSaveCustomDocument",

				JSON.stringify([
					{
						resource: { external: "file:///a.txt" },

						viewType: "land.editor",
					},

					0,
				]),
			),
		).toBe("null");

		await Reverse.Notification(
			"ExtHostCustomEditors$resolveCustomEditor",

			JSON.stringify([
				{ external: "file:///a.txt" },

				"land.editor",

				"panel-3",
			]),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostCustomEditors");

		expect(RPC.Calls[0]!.Method).toBe("$onSave");

		expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
			Resource,

			"land.editor",
		]);

		expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostCustomEditors");

		expect(RPC.Calls[1]!.Method).toBe("$resolveCustomEditor");

		expect(RPC.Calls[1]!.Args.slice(0, 5)).toEqual([
			Resource,

			"panel-3",

			"land.editor",

			{
				active: false,

				contentOptions: {},

				options: {},

				title: "",
			},

			0,
		]);

		expect(RPC.Calls[1]!.Args[5]).toBe(CancellationTokenStub);
	});

	it("debug.focusStackFrame maps focus DTOs and clears on null", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({
				focus: {
					frameId: 3,

					kind: "stackFrame",

					sessionId: "s1",

					threadId: 2,
				},
			}),
		);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({
				focus: { kind: "thread", sessionId: "s1", threadId: 2 },
			}),
		);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({ focus: null }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[0]!.Method).toBe("$acceptStackFrameFocus");

		expect(RPC.Calls[0]!.Args).toEqual([
			{
				frameId: 3,

				kind: "stackFrame",

				sessionId: "s1",

				threadId: 2,
			},
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			{ kind: "thread", sessionId: "s1", threadId: 2 },
		]);

		expect(RPC.Calls[2]!.Args).toEqual([undefined]);
	});

	it("new routes reject missing required fields and invalid focus", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Notification(
				"tree.releaseDragOperation",

				JSON.stringify({}),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingOperationUUID:tree.releaseDragOperation",
		});

		await expect(
			Reverse.Request(
				"scm.validateInput",

				JSON.stringify({ value: "x" }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:scm.validateInput",
		});

		await expect(
			Reverse.Request(
				"debug.focusStackFrame",

				JSON.stringify({
					focus: { kind: "stackFrame", sessionId: "s1" },
				}),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidFocus:debug.focusStackFrame",
		});
	});

	it("unknown methods answer explicit unmapped errors", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(Reverse.Request("nope", "{}")).rejects.toMatchObject({
			Status: gRPCStatus.NotFound,

			message: "Cocoon:Reverse:UnmappedRequest:nope",
		});

		await expect(Reverse.Notification("nope", "{}")).rejects.toMatchObject({
			Status: gRPCStatus.Unimplemented,

			message: "Cocoon:Reverse:UnmappedNotification:nope",
		});
	});

	it("invalid JSON and missing handles are explicit InvalidArgument errors", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Notification("webview.message", "{"),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidJSON:webview.message",
		});

		await expect(
			Reverse.Notification("webview.message", "{}"),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:webview.message",
		});
	});

	it("known-method failures are wrapped with the method name", async () => {
		await expect(
			CreateReverse(
				{
					getProxy: () => ({
						$resolveWebviewView: async () => {
							throw new Error(
								"No view provider found for 'land.view'",
							);
						},
					}),
				},

				ExtHostContext,
			).Request(
				"webview.resolveView",

				JSON.stringify({ handle: "v", viewId: "land.view" }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.Internal,

			message:
				"Cocoon:Reverse:Failed:webview.resolveView:No view provider found for 'land.view'",
		});
	});

	it("extensionHostMessage is not mapped here", () => {
		expect(ReverseNotifications["extensionHostMessage"]).toBeUndefined();

		expect(ReverseRequests["extensionHostMessage"]).toBeUndefined();
	});

	it("CreateReverse rejects a missing RPC", () => {
		expect(() => CreateReverse(undefined, ExtHostContext)).toThrowError(
			"Cocoon:Reverse:RPC:Unavailable",
		);
	});

	it("RelayMethod maps tree drop-file data to $tree:resolveDropFileData", () => {
		expect(
			RelayMethod(
				"ExtHostRPC/MainThreadTreeViewsShape",

				"$resolveDropFileData",
			),
		).toBe("$tree:resolveDropFileData");
	});

	it("model, document, file-operation and theme notifications reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptModelAdded",

			JSON.stringify([
				{
					encoding: "utf8",
					eol: "\n",
					isDirty: false,
					languageId: "typescript",
					lines: ["const a = 1;", "const b = 2;"],
					uri: "file:///a.ts",
					version: 1,
				},
			]),
		);

		await Reverse.Notification(
			"$acceptModelChanged",

			JSON.stringify([
				{ $mid: 1, external: "file:///a.ts" },

				{
					changes: [
						{
							range: {
								endColumn: 1,
								endLineNumber: 1,
								startColumn: 1,
								startLineNumber: 1,
							},
							rangeLength: 0,
							rangeOffset: 0,
							text: "x",
						},
					],
					isDirty: true,
					versionId: 2,
				},
			]),
		);

		await Reverse.Notification(
			"$acceptModelChanged",

			JSON.stringify([
				{ $mid: 1, external: "file:///a.ts" },

				{
					changes: [],
					content: "one\ntwo",
					isDirty: false,
					versionId: 3,
				},
			]),
		);

		await Reverse.Notification(
			"$acceptModelSaved",

			JSON.stringify({ uri: "file:///a.ts" }),
		);

		await Reverse.Notification(
			"document.willSave",

			JSON.stringify({ reason: 1, uri: "file:///a.ts" }),
		);

		await Reverse.Notification(
			"$acceptDidCreateFiles",

			JSON.stringify({ files: [{ uri: "file:///new.ts" }] }),
		);

		await Reverse.Notification(
			"$acceptDidDeleteFiles",

			JSON.stringify({ files: [{ uri: "file:///old.ts" }] }),
		);

		await Reverse.Notification(
			"$acceptDidRenameFiles",

			JSON.stringify({
				files: [{ newUri: "file:///b.ts", oldUri: "file:///a.ts" }],
			}),
		);

		await Reverse.Notification(
			"$onDidReceiveMessage",

			JSON.stringify(["panel-1", { type: "ready" }]),
		);

		await Reverse.Notification(
			"$acceptActiveColorTheme",

			JSON.stringify({ id: "hc-light", kind: 4 }),
		);

		await Reverse.Notification(
			"$acceptModelRemoved",

			JSON.stringify([{ $mid: 1, external: "file:///a.ts" }]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta",

				"ExtHostDocuments.$acceptModelChanged",

				"ExtHostDocuments.$acceptModelChanged",

				"ExtHostDocuments.$acceptModelSaved",

				"ExtHostDocumentSaveParticipant.$participateInSave",

				"ExtHostFileSystemEventService.$onDidRunFileOperation",

				"ExtHostFileSystemEventService.$onDidRunFileOperation",

				"ExtHostFileSystemEventService.$onDidRunFileOperation",

				"ExtHostWebviews.$onMessage",

				"ExtHostTheming.$onColorThemeChange",

				"ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta",
			],
		);

		const Added = RPC.Calls[0]!.Args[0].addedDocuments[0];

		expect(Added.uri).toEqual({
			authority: "",
			fragment: "",
			path: "/a.ts",
			query: "",
			scheme: "file",
		});

		expect(Added.lines).toEqual(["const a = 1;", "const b = 2;"]);

		expect(Added.EOL).toBe("\n");

		expect(Added.versionId).toBe(1);

		expect(Added.languageId).toBe("typescript");

		const Delta = RPC.Calls[1]!.Args;

		expect(Delta[0].path).toBe("/a.ts");

		expect(Delta[1].versionId).toBe(2);

		expect(Delta[1].changes).toHaveLength(1);

		expect(Delta[2]).toBe(true);

		const Replaced = RPC.Calls[2]!.Args;

		expect(Replaced[1].changes).toEqual([
			{
				range: {
					// The mirrored last line is "const b = 2;" (12 chars);
					// VS Code's exclusive end position is length + 1 = column 13.
					endColumn: 13,
					endLineNumber: 2,
					startColumn: 1,
					startLineNumber: 1,
				},
				rangeLength: 0,
				rangeOffset: 0,
				text: "one\ntwo",
			},
		]);

		expect(Replaced[2]).toBe(false);

		expect(RPC.Calls[3]!.Args[0].path).toBe("/a.ts");

		expect(RPC.Calls[4]!.Args[0].path).toBe("/a.ts");

		expect(RPC.Calls[4]!.Args[1]).toBe(1);

		expect(RPC.Calls[5]!.Args[0]).toBe(0);

		expect(RPC.Calls[5]!.Args[1]).toEqual([
			{
				target: {
					authority: "",
					fragment: "",
					path: "/new.ts",
					query: "",
					scheme: "file",
				},
			},
		]);

		expect(RPC.Calls[6]!.Args[0]).toBe(1);

		expect(RPC.Calls[7]!.Args[0]).toBe(2);

		expect(RPC.Calls[7]!.Args[1][0].source.path).toBe("/a.ts");

		expect(RPC.Calls[7]!.Args[1][0].target.path).toBe("/b.ts");

		expect(RPC.Calls[8]!.Args).toEqual([
			"panel-1",

			'{"type":"ready"}',

			{ value: [] },
		]);

		expect(RPC.Calls[9]!.Args).toEqual(["hcLight"]);

		expect(RPC.Calls[10]!.Args[0].removedDocuments[0].path).toBe("/a.ts");
	});

	it("terminal, task, authentication, debug and tree notifications reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptTerminalOpened",

			JSON.stringify({ id: 1, name: "bash", pid: 42 }),
		);

		await Reverse.Notification(
			"$acceptTerminalProcessData",

			JSON.stringify([1, "hi"]),
		);

		await Reverse.Notification(
			"$acceptTerminalProcessExit",

			JSON.stringify([1]),
		);

		await Reverse.Notification(
			"$acceptTerminalClosed",

			JSON.stringify({ id: 1 }),
		);

		await Reverse.Notification(
			"$acceptActiveTerminalChanged",

			JSON.stringify({ id: null }),
		);

		await Reverse.Notification(
			"$acceptTerminalStateChanged",

			JSON.stringify([{ id: 2, interactedWith: true }]),
		);

		await Reverse.Notification(
			"$acceptTerminalShellIntegrationActivated",

			JSON.stringify({ id: 2 }),
		);

		await Reverse.Notification(
			"$acceptTerminalCwdChange",

			JSON.stringify({ cwd: "/tmp", id: 2 }),
		);

		await Reverse.Notification(
			"$acceptTerminalShellExecutionStart",

			JSON.stringify({ commandLine: "ls", cwd: "/tmp", id: 2 }),
		);

		await Reverse.Notification(
			"$acceptTerminalShellExecutionEnd",

			JSON.stringify({
				commandLine: "ls",
				cwd: "/tmp",
				exitCode: 0,
				id: 2,
			}),
		);

		await Reverse.Notification(
			"$acceptExecutedTerminalCommand",

			JSON.stringify({
				commandLine: "ls",
				cwd: "/tmp",
				exitCode: 0,
				id: 2,
			}),
		);

		await Reverse.Notification(
			"ExtHostTaskService$onDidStartTask",

			JSON.stringify([
				{ id: "t1", task: { definition: { type: "shell" } } },

				0,

				{ type: "shell" },
			]),
		);

		await Reverse.Notification(
			"ExtHostTaskService$onDidStartTaskProcess",

			JSON.stringify([{ id: "t1", processId: 42 }]),
		);

		await Reverse.Notification(
			"ExtHostTaskService$onDidEndTaskProcess",

			JSON.stringify([{ exitCode: 0, id: "t1" }]),
		);

		await Reverse.Notification(
			"ExtHostTaskService$onDidEndTask",

			JSON.stringify([{ id: "t1" }]),
		);

		await Reverse.Notification(
			"$onDidChangeAuthenticationSessions",

			JSON.stringify({ providerId: "github" }),
		);

		await Reverse.Notification(
			"ExtHostDebug$onDidStartDebugSession",

			JSON.stringify([
				{
					configuration: { type: "node" },
					id: "s1",
					name: "Run",
					type: "node",
				},
			]),
		);

		await Reverse.Notification(
			"ExtHostDebug$onDidTerminateDebugSession",

			JSON.stringify([{ id: "s1" }]),
		);

		await Reverse.Notification(
			"$treeView:selectionChanged",

			JSON.stringify({
				focus: "a",
				selectedHandles: ["a"],
				viewId: "v",
			}),
		);

		await Reverse.Notification(
			"$treeView:expandElement",

			JSON.stringify({
				elementHandle: "a",
				expanded: true,
				viewId: "v",
			}),
		);

		await Reverse.Notification(
			"$treeView:collapseElement",

			JSON.stringify({
				elementHandle: "a",
				expanded: false,
				viewId: "v",
			}),
		);

		await Reverse.Notification(
			"$treeView:visibilityChanged",

			JSON.stringify({ viewId: "v", visible: true }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostTerminalService.$acceptTerminalOpened",

				"ExtHostTerminalService.$acceptTerminalProcessId",

				"ExtHostTerminalService.$acceptTerminalProcessData",

				"ExtHostTerminalService.$acceptTerminalClosed",

				"ExtHostTerminalService.$acceptTerminalClosed",

				"ExtHostTerminalService.$acceptActiveTerminalChanged",

				"ExtHostTerminalService.$acceptTerminalInteraction",

				"ExtHostTerminalShellIntegration.$shellIntegrationChange",

				"ExtHostTerminalShellIntegration.$cwdChange",

				"ExtHostTerminalShellIntegration.$shellExecutionStart",

				"ExtHostTerminalShellIntegration.$shellExecutionEnd",

				"ExtHostTerminalService.$acceptDidExecuteCommand",

				"ExtHostTask.$onDidStartTask",

				"ExtHostTask.$onDidStartTaskProcess",

				"ExtHostTask.$onDidEndTaskProcess",

				"ExtHostTask.$OnDidEndTask",

				"ExtHostAuthentication.$onDidChangeAuthenticationSessions",

				"ExtHostDebugService.$acceptDebugSessionStarted",

				"ExtHostDebugService.$acceptDebugSessionTerminated",

				"ExtHostTreeViews.$setSelectionAndFocus",

				"ExtHostTreeViews.$setExpanded",

				"ExtHostTreeViews.$setExpanded",

				"ExtHostTreeViews.$setVisible",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([
			1,

			undefined,

			"bash",

			{ name: "bash" },
		]);

		expect(RPC.Calls[1]!.Args).toEqual([1, 42]);

		expect(RPC.Calls[2]!.Args).toEqual([1, "hi"]);

		expect(RPC.Calls[3]!.Args).toEqual([1, undefined, undefined]);

		expect(RPC.Calls[4]!.Args).toEqual([1, undefined, undefined]);

		expect(RPC.Calls[5]!.Args).toEqual([null]);

		expect(RPC.Calls[6]!.Args).toEqual([2]);

		expect(RPC.Calls[7]!.Args).toEqual([2, false]);

		expect(RPC.Calls[8]!.Args).toEqual([2, "/tmp"]);

		expect(RPC.Calls[9]!.Args).toEqual([2, false, "ls", 0, false, "/tmp"]);

		expect(RPC.Calls[10]!.Args).toEqual([2, "ls", 0, false, 0]);

		expect(RPC.Calls[11]!.Args).toEqual([
			2,

			{
				commandLine: "ls",
				cwd: "/tmp",
				exitCode: 0,
				output: undefined,
			},
		]);

		expect(RPC.Calls[12]!.Args.slice(0, 3)).toEqual([
			{ id: "t1", task: { definition: { type: "shell" } } },

			0,

			{ type: "shell" },
		]);

		expect(RPC.Calls[13]!.Args).toEqual([{ id: "t1", processId: 42 }]);

		expect(RPC.Calls[14]!.Args).toEqual([{ exitCode: 0, id: "t1" }]);

		expect(RPC.Calls[15]!.Args.slice(0, 1)).toEqual([{ id: "t1" }]);

		expect(RPC.Calls[16]!.Args).toEqual(["github", "github", undefined]);

		expect(RPC.Calls[17]!.Args).toEqual([
			{
				configuration: { type: "node" },
				id: "s1",
				name: "Run",
				type: "node",
			},
		]);

		expect(RPC.Calls[18]!.Args).toEqual([{ id: "s1" }]);

		expect(RPC.Calls[19]!.Args).toEqual(["v", ["a"], "a"]);

		expect(RPC.Calls[20]!.Args).toEqual(["v", "a", true]);

		expect(RPC.Calls[21]!.Args).toEqual(["v", "a", false]);

		expect(RPC.Calls[22]!.Args).toEqual(["v", true]);
	});

	it("status-bar, commands, content, tree and debug requests reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Request(
			"ExtHostStatusBar$ProvideStatusbarTooltip",

			JSON.stringify(["entry-1"]),
		);

		await Reverse.Request(
			"ExtHostCommands$ExecuteContributedCommand",

			JSON.stringify(["cmd", [1, 2]]),
		);

		await Reverse.Request(
			"$provideTextDocumentContent",

			JSON.stringify([4, "file:///virtual.ts"]),
		);

		await Reverse.Request(
			"ExtHostDebug$resolveDebugConfiguration",

			JSON.stringify([7, "file:///w", { type: "node" }]),
		);

		await Reverse.Request(
			"ExtHostDebug$createDebugAdapterDescriptor",

			JSON.stringify([
				3,

				{
					configuration: { type: "node" },
					id: "s1",
					name: "Run",
					type: "node",
				},
			]),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostStatusBar");

		expect(RPC.Calls[0]!.Method).toBe("$provideTooltip");

		expect(RPC.Calls[0]!.Args[0]).toBe("entry-1");

		expect(RPC.Calls[0]!.Args[1]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostCommands");

		expect(RPC.Calls[1]!.Method).toBe("$executeContributedCommand");

		expect(RPC.Calls[1]!.Args).toEqual(["cmd", 1, 2]);

		expect(RPC.Calls[2]!.Shape).toBe("ExtHostDocumentContentProviders");

		expect(RPC.Calls[2]!.Method).toBe("$provideTextDocumentContent");

		expect(RPC.Calls[2]!.Args[0]).toBe(4);

		expect(RPC.Calls[2]!.Args[1].path).toBe("/virtual.ts");

		expect(RPC.Calls[3]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[3]!.Method).toBe("$resolveDebugConfiguration");

		expect(RPC.Calls[3]!.Args.slice(0, 3)).toEqual([
			7,

			{
				authority: "",
				fragment: "",
				path: "/w",
				query: "",
				scheme: "file",
			},

			{ type: "node" },
		]);

		expect(RPC.Calls[3]!.Args[3]).toBe(CancellationTokenStub);

		expect(RPC.Calls[4]!.Method).toBe("$provideDebugAdapter");

		expect(RPC.Calls[4]!.Args[0]).toBe(3);

		await expect(
			Reverse.Request(
				"$provideTextDocumentContent",

				JSON.stringify(["file:///virtual.ts"]),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:$provideTextDocumentContent",
		});

		await expect(
			Reverse.Request(
				"ExtHostDebug$resolveDebugConfiguration",

				JSON.stringify(["node", { type: "node" }]),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingHandle:ExtHostDebug$resolveDebugConfiguration",
		});

		await expect(
			Reverse.Request(
				"ExtHostDebug$createDebugAdapterDescriptor",

				JSON.stringify(["node", {}]),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingHandle:ExtHostDebug$createDebugAdapterDescriptor",
		});
	});

	it("ExtHostAuthentication$getSession and $getAccounts derive from $getSessions", async () => {
		const Calls: any[] = [];

		const Sessions = [
			{
				accessToken: "token-1",
				account: { id: "acct-1", label: "Alice" },
				id: "s1",
				scopes: ["read"],
			},
			{
				accessToken: "token-2",
				account: { id: "acct-1", label: "Alice" },
				id: "s2",
				scopes: ["read"],
			},
			{
				accessToken: "token-3",
				account: { id: "acct-2", label: "Bob" },
				id: "s3",
				scopes: ["read"],
			},
		];

		const Reverse = CreateReverse(
			{
				getProxy: (Identifier: any) =>
					Identifier.sid === "ExtHostAuthentication"
						? {
								$getSessions: async (...Args: any[]) => {
									Calls.push(Args);

									return Sessions;
								},
							}
						: undefined,
			},

			ExtHostContext,
		);

		expect(
			JSON.parse(
				await Reverse.Request(
					"ExtHostAuthentication$getSession",

					JSON.stringify([
						"github",

						["read"],

						{ createIfNone: true },
					]),
				),
			),
		).toEqual(Sessions[0]);

		expect(
			JSON.parse(
				await Reverse.Request(
					"ExtHostAuthentication$getAccounts",

					JSON.stringify(["github"]),
				),
			),
		).toEqual([
			{ id: "acct-1", label: "Alice" },

			{ id: "acct-2", label: "Bob" },
		]);

		expect(Calls[0]).toEqual(["github", ["read"], { createIfNone: true }]);

		expect(Calls[1]).toEqual(["github", [], {}]);
	});

	it("tree child requests adapt ExtHostTreeViews.$getChildren replies", async () => {
		const Calls: any[] = [];

		const Reverse = CreateReverse(
			{
				getProxy: (Identifier: any) =>
					Identifier.sid === "ExtHostTreeViews"
						? {
								$getChildren: async (...Args: any[]) => {
									Calls.push(Args);

									return [
										[
											0,
											{
												collapsibleState: 1,

												handle: "child-1",

												icon: {
													external:
														"file:///icon.png",
												},

												label: { label: "Child" },
											},
										],
									];
								},
							}
						: undefined,
			},

			ExtHostContext,
		);

		const Expected = {
			collapsibleState: 1,

			handle: "child-1",

			icon: "file:///icon.png",

			isCollapsed: true,

			label: "Child",
		};

		expect(
			JSON.parse(
				await Reverse.Request(
					"$provideTreeChildren",

					JSON.stringify({ treeItemHandle: "root", viewId: "v" }),
				),
			),
		).toEqual({ items: [Expected] });

		expect(
			JSON.parse(
				await Reverse.Request(
					"ExtHostTreeView$getChildren",

					JSON.stringify(["v", "root"]),
				),
			),
		).toEqual([Expected]);

		expect(Calls[0]).toEqual(["v", ["root"]]);

		expect(Calls[1]).toEqual(["v", ["root"]]);

		expect(
			JSON.parse(
				await Reverse.Request(
					"$getChildren",

					JSON.stringify(["v"]),
				),
			),
		).toEqual({ items: [Expected] });

		expect(
			JSON.parse(
				await Reverse.Request(
					"$getChildren",

					JSON.stringify(["v", ["root"]]),
				),
			),
		).toEqual({ items: [Expected] });

		expect(Calls[2]).toEqual(["v", undefined]);

		expect(Calls[3]).toEqual(["v", ["root"]]);
	});

	it("preserves a { light, dark } tree icon pair as icon + iconDark", async () => {
		const Result = JSON.parse(
			await CreateReverse(
				{
					getProxy: (Identifier: any) =>
						Identifier.sid === "ExtHostTreeViews"
							? {
									$getChildren: async () => [
										[
											0,
											{
												collapsibleState: 0,

												handle: "child-1",

												icon: {
													dark: {
														external:
															"file:///dark.svg",
													},

													light: {
														external:
															"file:///light.svg",
													},
												},

												label: { label: "Child" },
											},
										],
									],
								}
							: undefined,
				},

				ExtHostContext,
			).Request(
				"$provideTreeChildren",

				JSON.stringify({ treeItemHandle: "root", viewId: "v" }),
			),
		);

		expect(Result.items[0].icon).toBe("file:///light.svg");

		expect(Result.items[0].iconDark).toBe("file:///dark.svg");

		expect(Result.items[0].iconName).toBeUndefined();
	});

	it("fs.* requests call ExtHostFileSystem and convert base64 buffers", async () => {
		const Calls: any[] = [];

		const Reverse = CreateReverse(
			{
				getProxy: (Identifier: any) =>
					Identifier.sid === "ExtHostFileSystem"
						? new Proxy(
								{},

								{
									get: (
										_Target: any,

										Name: string | symbol,
									) => {
										if (
											typeof Name !== "string" ||
											Name.charCodeAt(0) !== 36
										) {
											return undefined;
										}

										return async (...Args: any[]) => {
											Calls.push({ Args, Method: Name });

											if (Name === "$readFile") {
												return {
													buffer: Uint8Array.from([
														104, 105,
													]),
													byteLength: 2,
												};
											}

											return undefined;
										};
									},
								},
							)
						: undefined,
			},

			ExtHostContext,
		);

		const Resource = {
			authority: "",
			fragment: "",
			path: "/a",
			query: "",
			scheme: "mem",
		};

		await Reverse.Request(
			"fs.stat",

			JSON.stringify({ handle: 5, resource: Resource }),
		);

		await Reverse.Request(
			"fs.readdir",

			JSON.stringify({ handle: 5, resource: Resource }),
		);

		expect(
			JSON.parse(
				await Reverse.Request(
					"fs.readFile",

					JSON.stringify({ handle: 5, resource: Resource }),
				),
			),
		).toEqual({ buffer: "aGk=" });

		await Reverse.Request(
			"fs.writeFile",

			JSON.stringify({
				content: "aGk=",
				handle: 5,
				options: { create: true, overwrite: true },
				resource: Resource,
			}),
		);

		await Reverse.Request(
			"fs.mkdir",

			JSON.stringify({ handle: 5, resource: Resource }),
		);

		await Reverse.Request(
			"fs.delete",

			JSON.stringify({
				handle: 5,
				options: { recursive: true },
				resource: Resource,
			}),
		);

		await Reverse.Request(
			"fs.rename",

			JSON.stringify({
				handle: 5,
				newUri: { ...Resource, path: "/b" },
				oldUri: Resource,
				options: { overwrite: true },
			}),
		);

		await Reverse.Request(
			"fs.copy",

			JSON.stringify({
				handle: 5,
				newUri: { ...Resource, path: "/c" },
				oldUri: Resource,
				options: { overwrite: false },
			}),
		);

		expect(Calls.map((Call) => Call.Method)).toEqual([
			"$stat",

			"$readdir",

			"$readFile",

			"$writeFile",

			"$mkdir",

			"$delete",

			"$rename",

			"$copy",
		]);

		expect(Calls[0]!.Args).toEqual([5, Resource]);

		expect(Calls[1]!.Args).toEqual([5, Resource]);

		expect(Calls[2]!.Args).toEqual([5, Resource]);

		expect(Calls[3]!.Args[0]).toBe(5);

		expect(Calls[3]!.Args[1]).toEqual(Resource);

		expect(Buffer.from(Calls[3]!.Args[2].buffer).toString()).toBe("hi");

		expect(Calls[3]!.Args[3]).toEqual({
			create: true,
			overwrite: true,
		});

		expect(Calls[4]!.Args).toEqual([5, Resource]);

		expect(Calls[5]!.Args).toEqual([5, Resource, { recursive: true }]);

		expect(Calls[6]!.Args[0]).toBe(5);

		expect(Calls[6]!.Args[1]).toEqual(Resource);

		expect(Calls[6]!.Args[2]).toEqual({
			authority: "",
			fragment: "",
			path: "/b",
			query: "",
			scheme: "mem",
		});

		expect(Calls[6]!.Args[3]).toEqual({ overwrite: true });

		expect(Calls[7]!.Args[2].path).toBe("/c");

		expect(Calls[7]!.Args[3]).toEqual({ overwrite: false });
	});

	it("language, will-file-operation and secret routes reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptLanguageIds",

			JSON.stringify({ ids: ["typescript", 7, "javascript"] }),
		);

		await Reverse.Notification(
			"ExtHostLanguages$acceptLanguageIds",

			JSON.stringify(["rust"]),
		);

		await Reverse.Notification(
			"$acceptSyntaxHighlightingThemeChanged",

			"{}",
		);

		await Reverse.Notification(
			"ExtHostSecretState$onDidChangePassword",

			JSON.stringify({ extensionId: "acme.ext", key: "token" }),
		);

		await Reverse.Notification(
			"$onDidChangePassword",

			JSON.stringify(["acme.ext", "apiKey"]),
		);

		expect(
			await Reverse.Request(
				"$onWillRunFileOperation",

				JSON.stringify({
					files: [{ uri: "file:///new.ts" }],
					operation: "create",
					timeout: 2500,
				}),
			),
		).toBe("null");

		await Reverse.Request(
			"ExtHostFileSystemEventService$onWillRunFileOperation",

			JSON.stringify({
				files: [
					{
						newUri: "file:///b.ts",
						oldUri: "file:///a.ts",
					},
				],
				operation: "rename",
			}),
		);

		const URI = (Path: string) => ({
			authority: "",
			fragment: "",
			path: Path,
			query: "",
			scheme: "file",
		});

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostLanguages.$acceptLanguageIds",

				"ExtHostLanguages.$acceptLanguageIds",

				"ExtHostLanguages.$acceptSyntaxHighlightingThemeChanged",

				"ExtHostSecretState.$onDidChangePassword",

				"ExtHostSecretState.$onDidChangePassword",

				"ExtHostFileSystemEventService.$onWillRunFileOperation",

				"ExtHostFileSystemEventService.$onWillRunFileOperation",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([["typescript", "javascript"]]);

		expect(RPC.Calls[1]!.Args).toEqual([["rust"]]);

		expect(RPC.Calls[2]!.Args).toEqual([]);

		expect(RPC.Calls[3]!.Args).toEqual([
			{ extensionId: "acme.ext", key: "token" },
		]);

		expect(RPC.Calls[4]!.Args).toEqual([
			{ extensionId: "acme.ext", key: "apiKey" },
		]);

		expect(RPC.Calls[5]!.Args).toEqual([
			0,

			[{ target: URI("/new.ts") }],

			2500,

			CancellationTokenStub,
		]);

		expect(RPC.Calls[6]!.Args).toEqual([
			2,

			[{ source: URI("/a.ts"), target: URI("/b.ts") }],

			5000,

			CancellationTokenStub,
		]);

		await expect(
			Reverse.Notification(
				"$acceptLanguageIds",

				JSON.stringify({ ids: "nope" }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingLanguageIDs:$acceptLanguageIds",
		});

		await expect(
			Reverse.Notification(
				"$onDidChangePassword",

				JSON.stringify({ key: "token" }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingSecretIdentity:$onDidChangePassword",
		});

		await expect(
			Reverse.Request(
				"$onWillRunFileOperation",

				JSON.stringify({ files: [] }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingOperation:$onWillRunFileOperation",
		});
	});

	it("language-feature resolve, release and inline routes reach ExtHostLanguageFeatures", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Request(
			"$resolveCompletionItem",

			JSON.stringify([5, 11]),
		);

		await Reverse.Request(
			"$resolveCodeAction",

			JSON.stringify([5, "action-1"]),
		);

		await Reverse.Notification(
			"$releaseCompletionItems",

			JSON.stringify([5, [1, 2]]),
		);

		await Reverse.Notification(
			"$releaseHover",

			JSON.stringify([5, "hover-1"]),
		);

		await Reverse.Notification(
			"$handleInlineCompletionDidShow",

			JSON.stringify([5, 3, { item: true }]),
		);

		await Reverse.Notification(
			"$freeInlineCompletionsList",

			JSON.stringify([5, [1, 2]]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostLanguageFeatures.$resolveCompletionItem",

				"ExtHostLanguageFeatures.$resolveCodeAction",

				"ExtHostLanguageFeatures.$releaseCompletionItems",

				"ExtHostLanguageFeatures.$releaseHover",

				"ExtHostLanguageFeatures.$handleInlineCompletionDidShow",

				"ExtHostLanguageFeatures.$freeInlineCompletionsList",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([5, 11, CancellationTokenStub]);

		expect(RPC.Calls[1]!.Args).toEqual([
			5,

			"action-1",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[2]!.Args).toEqual([5, [1, 2]]);

		expect(RPC.Calls[3]!.Args).toEqual([5, "hover-1"]);

		expect(RPC.Calls[4]!.Args).toEqual([5, 3, { item: true }]);

		expect(RPC.Calls[5]!.Args).toEqual([5, [1, 2]]);
	});

	it("language-feature prepare/resolve/release/inline lifecycle routes cover every sender", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		MarkRelayedDocumentAdded({ path: "/orig.ts", scheme: "file" });

		MarkRelayedDocumentAdded({ path: "/mod.ts", scheme: "file" });

		MarkRelayedDocumentAdded({ path: "/r.ts", scheme: "file" });

		const URI = (Path: string) => ({
			authority: "",

			fragment: "",

			path: Path,

			query: "",

			scheme: "file",
		});

		type Case = {
			Args: any[];

			Key: string;

			Kind: "Notification" | "Request";

			Payload: any[];
		};

		const ResolveCase = (Key: string, ID: any): Case => ({
			Args: [5, ID, CancellationTokenStub],

			Key,

			Kind: "Request",

			Payload: [5, ID],
		});

		const ReleaseCase = (Key: string, ID: any): Case => ({
			Args: [5, ID],

			Key,

			Kind: "Notification",

			Payload: [5, ID],
		});

		const InlineCase = (Key: string, Rest: any[]): Case => ({
			Args: [5, ...Rest],

			Key,

			Kind: "Notification",

			Payload: [5, ...Rest],
		});

		const Cases: Case[] = [
			{
				Args: [
					5,

					URI("/orig.ts"),

					1,

					URI("/mod.ts"),

					2,

					{ changes: [{ a: 1 }] },

					CancellationTokenStub,
				],

				Key: "$provideStructuralDiff",

				Kind: "Request",

				Payload: [
					5,

					{ $mid: 1, external: "file:///orig.ts" },

					1,

					{ $mid: 1, external: "file:///mod.ts" },

					2,

					{ changes: [{ a: 1 }] },
				],
			},

			{
				Args: [
					5,

					URI("/r.ts"),

					{ column: 3, lineNumber: 2 },

					CancellationTokenStub,
				],

				Key: "$resolveRenameLocation",

				Kind: "Request",

				Payload: [
					5,

					{ $mid: 1, external: "file:///r.ts" },

					{ character: 3, line: 2 },
				],
			},

			ResolveCase("$resolveCodeLens", { id: "lens" }),

			ResolveCase("$resolveDocumentLink", "link-1"),

			ResolveCase("$resolveDropEdit", "drop-1"),

			ResolveCase("$resolveInlayHint", "hint-1"),

			ResolveCase("$resolveWorkspaceSymbol", { name: "sym" }),

			ReleaseCase("$releaseCallHierarchy", "session-1"),

			ReleaseCase("$releaseCodeActions", "action-1"),

			ReleaseCase("$releaseCodeLenses", "lens-1"),

			ReleaseCase("$releaseDocumentLinks", "link-1"),

			ReleaseCase("$releaseDocumentOnDropEdits", "drop-1"),

			ReleaseCase("$releaseInlayHints", "hint-1"),

			ReleaseCase("$releaseSignatureHelp", "sig-1"),

			ReleaseCase("$releaseTypeHierarchy", "type-1"),

			ReleaseCase("$releaseWorkspaceSymbols", "sym-1"),

			InlineCase("$handleInlineCompletionPartialAccept", [
				"pid",

				0,

				2,

				{ acceptedCharacters: "ab" },
			]),

			InlineCase("$handleInlineCompletionEndOfLifetime", [
				"pid",

				0,

				"reason",
			]),

			InlineCase("$handleInlineCompletionRejection", ["pid", 0]),

			InlineCase("$handleInlineCompletionSetCurrentModelId", ["model-1"]),

			InlineCase("$handleInlineCompletionSetProviderOption", [
				"option-1",

				"value-1",
			]),
		];

		for (const Case of Cases) {
			if (Case.Kind === "Request") {
				await Reverse.Request(Case.Key, JSON.stringify(Case.Payload));
			} else {
				await Reverse.Notification(
					Case.Key,

					JSON.stringify(Case.Payload),
				);
			}
		}

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			Cases.map((Case) => `ExtHostLanguageFeatures.${Case.Key}`),
		);

		for (const [Index, Case] of Cases.entries()) {
			expect(RPC.Calls[Index]!.Shape).toBe("ExtHostLanguageFeatures");

			expect(RPC.Calls[Index]!.Args).toEqual(Case.Args);
		}
	});

	it("language-model model, access-list and tool notifications reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"ExtHostChatProvider$onChatModelsChange",

			"{}",
		);

		await Reverse.Notification(
			"ExtHostChatProvider$updateModelAccesslist",

			JSON.stringify({
				data: [
					{
						enabled: true,
						from: "Acme.Ext",
						to: { value: "Other.Ext" },
					},
				],
			}),
		);

		await Reverse.Notification(
			"ExtHostLanguageModelTools$onDidChangeTools",

			JSON.stringify({
				tools: [{ displayName: "Tool", id: "tool-1" }],
			}),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostChatProvider.$onChatModelsChange",

				"ExtHostChatProvider.$updateModelAccesslist",

				"ExtHostLanguageModelTools.$onDidChangeTools",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([]);

		expect(RPC.Calls[1]!.Args).toEqual([
			[
				{
					enabled: true,
					from: { _lower: "acme.ext", value: "Acme.Ext" },
					to: { _lower: "other.ext", value: "Other.Ext" },
				},
			],
		]);

		expect(RPC.Calls[2]!.Args).toEqual([
			[{ displayName: "Tool", id: "tool-1" }],
		]);
	});

	it("workspace trust, MCP, debug-visualizer and edit-session routes reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification("$onDidGrantWorkspaceTrust", "{}");

		await Reverse.Notification(
			"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders",

			"{}",
		);

		await Reverse.Notification(
			"$onDidChangeMcpServerDefinitions",

			JSON.stringify({ servers: [{ id: "s1" }] }),
		);

		await Reverse.Notification(
			"$sendMessage",

			JSON.stringify({
				id: "s1",
				message: { jsonrpc: "2.0" },
			}),
		);

		await Reverse.Notification(
			"$stopMcp",

			JSON.stringify({ id: "s1" }),
		);

		await Reverse.Request(
			"$resolveMcpLaunch",

			JSON.stringify({ collectionId: "c1", label: "Label" }),
		);

		await Reverse.Request(
			"ExtHostMcp$resolveMcpLaunch",

			JSON.stringify(["c2", "Label 2"]),
		);

		await Reverse.Request(
			"ExtHostDebugService$provideDebugVisualizers",

			JSON.stringify(["ext.one", "v1", { x: 1 }]),
		);

		await Reverse.Request(
			"ExtHostDebugService$getVisualizerTreeItem",

			JSON.stringify({ element: { id: 1 }, treeId: "t1" }),
		);

		await Reverse.Notification(
			"ExtHostDebugService$executeDebugVisualizerCommand",

			JSON.stringify({ id: "v1" }),
		);

		const URI = {
			authority: "",
			fragment: "",
			path: "/w",
			query: "",
			scheme: "file",
		};

		await Reverse.Request(
			"ExtHostWorkspace$getEditSessionIdentifier",

			JSON.stringify({
				workspaceFolder: { $mid: 1, external: "file:///w" },
			}),
		);

		await Reverse.Request(
			"ExtHostWorkspace$provideEditSessionIdentityMatch",

			JSON.stringify({
				identity1: "i1",
				identity2: "i2",
				workspaceFolder: { external: "file:///w" },
			}),
		);

		await Reverse.Request(
			"ExtHostWorkspace$onWillCreateEditSessionIdentity",

			JSON.stringify({
				timeout: 2500,
				workspaceFolder: { external: "file:///w" },
			}),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostWorkspace.$onDidGrantWorkspaceTrust",

				"ExtHostWorkspace.$onDidChangeWorkspaceTrustedFolders",

				"ExtHostMcp.$onDidChangeMcpServerDefinitions",

				"ExtHostMcp.$sendMessage",

				"ExtHostMcp.$stopMcp",

				"ExtHostMcp.$resolveMcpLaunch",

				"ExtHostMcp.$resolveMcpLaunch",

				"ExtHostDebugService.$provideDebugVisualizers",

				"ExtHostDebugService.$getVisualizerTreeItem",

				"ExtHostDebugService.$executeDebugVisualizerCommand",

				"ExtHostWorkspace.$getEditSessionIdentifier",

				"ExtHostWorkspace.$provideEditSessionIdentityMatch",

				"ExtHostWorkspace.$onWillCreateEditSessionIdentity",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([]);

		expect(RPC.Calls[1]!.Args).toEqual([]);

		expect(RPC.Calls[2]!.Args).toEqual([[{ id: "s1" }]]);

		expect(RPC.Calls[3]!.Args).toEqual(["s1", { jsonrpc: "2.0" }]);

		expect(RPC.Calls[4]!.Args).toEqual(["s1"]);

		expect(RPC.Calls[5]!.Args).toEqual(["c1", "Label"]);

		expect(RPC.Calls[6]!.Args).toEqual(["c2", "Label 2"]);

		expect(RPC.Calls[7]!.Args).toEqual([
			"ext.one",

			"v1",

			{ x: 1 },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[8]!.Args).toEqual(["t1", { id: 1 }]);

		expect(RPC.Calls[9]!.Args).toEqual(["v1"]);

		expect(RPC.Calls[10]!.Args).toEqual([URI, CancellationTokenStub]);

		expect(RPC.Calls[11]!.Args).toEqual([
			URI,

			"i1",

			"i2",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[12]!.Args).toEqual([URI, CancellationTokenStub, 2500]);
	});

	it("storage, telemetry, tunnel and browser callbacks reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptValue",

			JSON.stringify({
				key: "memento",
				shared: true,
				value: { a: 1 },
			}),
		);

		await Reverse.Notification(
			"ExtHostTelemetry$initializeTelemetryLevel",

			JSON.stringify({
				level: "all",
				productConfig: { usage: false },
				supportsTelemetry: true,
			}),
		);

		await Reverse.Notification(
			"$onDidChangeTelemetryLevel",

			JSON.stringify({ level: "error" }),
		);

		await Reverse.Notification(
			"ExtHostTunnelService$closeTunnel",

			JSON.stringify({
				remote: { host: "localhost", port: 3000 },
				silent: true,
			}),
		);

		await Reverse.Notification("$onDidTunnelsChange", "{}");

		await Reverse.Notification(
			"ExtHostTunnelService$registerCandidateFinder",

			JSON.stringify({ enable: true }),
		);

		await Reverse.Request(
			"ExtHostTunnelService$providePortAttributes",

			JSON.stringify({
				commandLine: "node",
				handles: [1],
				pid: 42,
				ports: [3000],
			}),
		);

		await Reverse.Request(
			"ExtHostTunnelService$applyCandidateFilter",

			JSON.stringify({ candidates: [{ port: 3000 }] }),
		);

		await Reverse.Notification(
			"ExtHostBrowsers$onDidOpenBrowserTab",

			JSON.stringify({
				dto: {
					id: "b1",
					title: "Tab",
					url: "https://example.com",
				},
			}),
		);

		await Reverse.Notification(
			"ExtHostBrowsers$onDidCloseBrowserTab",

			JSON.stringify({ browserId: "b1" }),
		);

		await Reverse.Notification(
			"ExtHostBrowsers$onCDPSessionMessage",

			JSON.stringify({
				message: { method: "Runtime.evaluate" },
				sessionId: "s1",
			}),
		);

		await Reverse.Notification(
			"ExtHostBrowsers$onCDPSessionClosed",

			JSON.stringify({ sessionId: "s1" }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostStorage.$acceptValue",

				"ExtHostTelemetry.$initializeTelemetryLevel",

				"ExtHostTelemetry.$onDidChangeTelemetryLevel",

				"ExtHostTunnelService.$closeTunnel",

				"ExtHostTunnelService.$onDidTunnelsChange",

				"ExtHostTunnelService.$registerCandidateFinder",

				"ExtHostTunnelService.$providePortAttributes",

				"ExtHostTunnelService.$applyCandidateFilter",

				"ExtHostBrowsers.$onDidOpenBrowserTab",

				"ExtHostBrowsers.$onDidCloseBrowserTab",

				"ExtHostBrowsers.$onCDPSessionMessage",

				"ExtHostBrowsers.$onCDPSessionClosed",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([true, "memento", '{"a":1}']);

		expect(RPC.Calls[1]!.Args).toEqual([
			3,

			true,

			{ error: true, usage: false },
		]);

		expect(RPC.Calls[2]!.Args).toEqual([2]);

		expect(RPC.Calls[3]!.Args).toEqual([
			{ host: "localhost", port: 3000 },

			true,
		]);

		expect(RPC.Calls[4]!.Args).toEqual([]);

		expect(RPC.Calls[5]!.Args).toEqual([true]);

		expect(RPC.Calls[6]!.Args).toEqual([
			[1],

			[3000],

			42,

			"node",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[7]!.Args).toEqual([[{ port: 3000 }]]);

		expect(RPC.Calls[8]!.Args).toEqual([
			{
				favicon: null,
				id: "b1",
				title: "Tab",
				url: "https://example.com",
			},
		]);

		expect(RPC.Calls[9]!.Args).toEqual(["b1"]);

		expect(RPC.Calls[10]!.Args).toEqual([
			"s1",

			{ method: "Runtime.evaluate" },
		]);

		expect(RPC.Calls[11]!.Args).toEqual(["s1"]);

		await expect(
			Reverse.Notification(
				"$acceptValue",

				JSON.stringify({ shared: true }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingKey:acceptValue",
		});
	});

	it("terminal provider callback routes reach ExtHostTerminalService", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Request(
			"$provideTerminalCompletions",

			JSON.stringify(["provider-1", { cursor: "x" }]),
		);

		await Reverse.Request(
			"ExtHostTerminalService$provideTerminalCompletions",

			JSON.stringify({ id: "provider-2", options: {} }),
		);

		await Reverse.Request(
			"$provideTerminalQuickFixes",

			JSON.stringify(["provider-1", { command: "x" }]),
		);

		await Reverse.Request(
			"$createContributedProfileTerminal",

			JSON.stringify(["provider-1", { shell: "bash" }]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostTerminalService.$provideTerminalCompletions",

				"ExtHostTerminalService.$provideTerminalCompletions",

				"ExtHostTerminalService.$provideTerminalQuickFixes",

				"ExtHostTerminalService.$createContributedProfileTerminal",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([
			"provider-1",

			{ cursor: "x" },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			"provider-2",

			{},

			CancellationTokenStub,
		]);

		expect(RPC.Calls[2]!.Args).toEqual([
			"provider-1",

			{ command: "x" },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[3]!.Args).toEqual(["provider-1", { shell: "bash" }]);
	});

	it("authentication and MCP routes reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$onDidUnregisterAuthenticationProvider",

			JSON.stringify(["github"]),
		);

		await Reverse.Notification(
			"ExtHostAuthentication$onDidUnregisterAuthenticationProvider",

			JSON.stringify({ providerId: "gitlab" }),
		);

		await Reverse.Notification(
			"$onDidChangeDynamicAuthProviderTokens",

			JSON.stringify(["github", "client-1", [{ accessToken: "a" }]]),
		);

		await Reverse.Notification(
			"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",

			JSON.stringify({
				authProviderId: "gitlab",
				clientId: "client-2",
				tokens: [],
			}),
		);

		await Reverse.Notification(
			"$startMcp",

			JSON.stringify([
				"s1",

				{
					defaultCwd: "/w",
					errorOnUserInteraction: true,
					launch: { type: "stdio" },
				},
			]),
		);

		await Reverse.Notification(
			"ExtHostMcp$startMcp",

			JSON.stringify({
				defaultCwd: "/x",
				id: "s2",
				launch: { type: "http" },
			}),
		);

		await Reverse.Request(
			"$substituteVariables",

			JSON.stringify(["file:///w", { command: "node", type: "stdio" }]),
		);

		await Reverse.Request(
			"ExtHostMcp$substituteVariables",

			JSON.stringify({
				value: { type: "http", uri: "http://x" },
				workspaceFolder: "file:///w2",
			}),
		);

		await Reverse.Request(
			"$expandEnvironmentVariables",

			JSON.stringify([{ command: "node", type: "stdio" }, "${env:FOO}"]),
		);

		await Reverse.Request(
			"ExtHostMcp$expandEnvironmentVariables",

			JSON.stringify({
				environmentVariableExpansion: "${env:BAR}",
				launch: { type: "stdio" },
			}),
		);

		await Reverse.Request(
			"$resolveMcpPolicyVariables",

			JSON.stringify(["A", "B"]),
		);

		await Reverse.Request(
			"ExtHostMcp$resolveMcpPolicyVariables",

			JSON.stringify({ values: ["C"] }),
		);

		await Reverse.Request("$waitForInitialCollectionProviders", "[]");

		await Reverse.Request(
			"ExtHostMcp$waitForInitialCollectionProviders",

			"null",
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostAuthentication.$onDidUnregisterAuthenticationProvider",

				"ExtHostAuthentication.$onDidUnregisterAuthenticationProvider",

				"ExtHostAuthentication.$onDidChangeDynamicAuthProviderTokens",

				"ExtHostAuthentication.$onDidChangeDynamicAuthProviderTokens",

				"ExtHostMcp.$startMcp",

				"ExtHostMcp.$startMcp",

				"ExtHostMcp.$substituteVariables",

				"ExtHostMcp.$substituteVariables",

				"ExtHostMcp.$expandEnvironmentVariables",

				"ExtHostMcp.$expandEnvironmentVariables",

				"ExtHostMcp.$resolveMcpPolicyVariables",

				"ExtHostMcp.$resolveMcpPolicyVariables",

				"ExtHostMcp.$waitForInitialCollectionProviders",

				"ExtHostMcp.$waitForInitialCollectionProviders",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual(["github"]);

		expect(RPC.Calls[1]!.Args).toEqual(["gitlab"]);

		expect(RPC.Calls[2]!.Args).toEqual([
			"github",

			"client-1",

			[{ accessToken: "a" }],
		]);

		expect(RPC.Calls[3]!.Args).toEqual(["gitlab", "client-2", []]);

		expect(RPC.Calls[4]!.Args).toEqual([
			"s1",

			{
				defaultCwd: "/w",
				errorOnUserInteraction: true,
				launch: { type: "stdio" },
			},
		]);

		expect(RPC.Calls[5]!.Args).toEqual([
			"s2",

			{ defaultCwd: "/x", launch: { type: "http" } },
		]);

		expect(RPC.Calls[6]!.Args).toEqual([
			"file:///w",

			{ command: "node", type: "stdio" },
		]);

		expect(RPC.Calls[7]!.Args).toEqual([
			"file:///w2",

			{ type: "http", uri: "http://x" },
		]);

		expect(RPC.Calls[8]!.Args).toEqual([
			{ command: "node", type: "stdio" },

			"${env:FOO}",
		]);

		expect(RPC.Calls[9]!.Args).toEqual([{ type: "stdio" }, "${env:BAR}"]);

		expect(RPC.Calls[10]!.Args).toEqual([["A", "B"]]);

		expect(RPC.Calls[11]!.Args).toEqual([["C"]]);

		expect(RPC.Calls[12]!.Args).toEqual([]);

		expect(RPC.Calls[13]!.Args).toEqual([]);
	});

	it("notebook serializer, status bar and LM buffer routes reach their proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const URI = (Path: string) => ({
			authority: "",

			fragment: "",

			path: Path,

			query: "",

			scheme: "file",
		});

		await Reverse.Notification(
			"notebook.releaseNotebookCellStatusBarItems",

			JSON.stringify(["cache-1"]),
		);

		await Reverse.Notification(
			"ExtHostNotebook$releaseNotebookCellStatusBarItems",

			JSON.stringify({ cacheId: "cache-2" }),
		);

		await Reverse.Request(
			"ExtHostNotebook$provideNotebookCellStatusBarItems",

			JSON.stringify([5, { $mid: 1, external: "file:///n.ipynb" }, 2]),
		);

		await Reverse.Request(
			"notebook.provideNotebookCellStatusBarItems",

			JSON.stringify({
				handle: 6,
				index: 1,
				uri: "file:///m.ipynb",
			}),
		);

		await Reverse.Request(
			"ExtHostNotebook$dataToNotebook",

			JSON.stringify([7, { buffer: "aGk=" }]),
		);

		await Reverse.Request(
			"notebook.notebookToData",

			JSON.stringify([
				8,

				{
					cells: [
						{
							outputs: [
								{
									items: [
										{
											mime: "text/plain",
											valueBytes: "aGk=",
										},
									],
								},
							],
						},
					],
				},
			]),
		);

		await Reverse.Notification(
			"$acceptDocumentAndEditorsDelta",

			JSON.stringify({
				addedDocuments: [
					{
						cells: [],
						metadata: {},
						uri: {},
						versionId: 1,
						viewType: "x",
					},
				],
			}),
		);

		await Reverse.Request(
			"ExtHostChatProvider$startChatRequest",

			JSON.stringify([
				"gpt",

				3,

				"ext",

				[
					{
						data: { buffer: "aGk=" },
						mimeType: "text/plain",
						type: "data",
					},
				],

				{ temperature: 0.2 },
			]),
		);

		await Reverse.Notification(
			"ExtHostChatProvider$acceptResponsePart",

			JSON.stringify([
				3,

				[
					{
						data: { buffer: "aGk=" },
						mimeType: "text/plain",
						type: "data",
					},
				],
			]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostNotebook.$releaseNotebookCellStatusBarItems",

				"ExtHostNotebook.$releaseNotebookCellStatusBarItems",

				"ExtHostNotebook.$provideNotebookCellStatusBarItems",

				"ExtHostNotebook.$provideNotebookCellStatusBarItems",

				"ExtHostNotebook.$dataToNotebook",

				"ExtHostNotebook.$notebookToData",

				"ExtHostNotebook.$acceptDocumentAndEditorsDelta",

				"ExtHostChatProvider.$startChatRequest",

				"ExtHostChatProvider.$acceptResponsePart",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual(["cache-1"]);

		expect(RPC.Calls[1]!.Args).toEqual(["cache-2"]);

		expect(RPC.Calls[2]!.Args).toEqual([
			5,

			URI("/n.ipynb"),

			2,

			CancellationTokenStub,
		]);

		expect(RPC.Calls[3]!.Args).toEqual([
			6,

			URI("/m.ipynb"),

			1,

			CancellationTokenStub,
		]);

		expect(RPC.Calls[4]!.Args[0]).toBe(7);

		expect(RPC.Calls[4]!.Args[1]).toBeDefined();

		expect(RPC.Calls[4]!.Args[1].buffer).toBeInstanceOf(Uint8Array);

		expect(RPC.Calls[4]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[5]!.Args[0]).toBe(8);

		expect(RPC.Calls[5]!.Args[1]).toBeDefined();

		expect(
			RPC.Calls[5]!.Args[1].value.cells[0].outputs[0].items[0].valueBytes
				.buffer,
		).toBeInstanceOf(Uint8Array);

		expect(RPC.Calls[5]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[6]!.Args[0]).toBeDefined();

		expect(RPC.Calls[7]!.Args[0]).toBe("gpt");

		expect(RPC.Calls[7]!.Args[1]).toBe(3);

		expect(RPC.Calls[7]!.Args[2]).toBe("ext");

		expect(RPC.Calls[7]!.Args[3]).toBeDefined();

		expect(RPC.Calls[7]!.Args[3].value[0].data.buffer).toBeInstanceOf(
			Uint8Array,
		);

		expect(RPC.Calls[7]!.Args[4]).toEqual({ temperature: 0.2 });

		expect(RPC.Calls[7]!.Args[5]).toBe(CancellationTokenStub);

		expect(RPC.Calls[8]!.Args[0]).toBe(3);

		expect(RPC.Calls[8]!.Args[1]).toBeDefined();

		expect(RPC.Calls[8]!.Args[1].value[0].data.buffer).toBeInstanceOf(
			Uint8Array,
		);
	});

	it("notebook document changes revive output buffers and forward metadata", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"ExtHostNotebookDocuments$acceptModelChanged",

			JSON.stringify([
				{ $mid: 1, external: "file:///nb.ipynb" },

				{
					value: {
						rawEvents: [
							{
								kind: 8,
								outputs: [
									{
										items: [
											{
												mime: "text/plain",
												value: "aGk=",
											},
										],
									},
								],
							},
							{
								kind: 9,
								outputItems: [
									{
										mime: "text/plain",
										value: "aGk=",
									},
								],
							},
							{ cell: { handle: 1 }, kind: 1 },
						],
						versionId: 7,
					},
				},

				true,

				{ metadata: { id: "m" } },
			]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			["ExtHostNotebookDocuments.$acceptModelChanged"],
		);

		const Call = RPC.Calls[0]!;

		expect(Call.Args[0]).toEqual({
			authority: "",

			fragment: "",

			path: "/nb.ipynb",

			query: "",

			scheme: "file",
		});

		expect(Call.Args[1].value.rawEvents).toHaveLength(3);

		expect(Call.Args[1].value.versionId).toBe(7);

		const Kind8 = Call.Args[1].value.rawEvents[0];

		expect(Kind8.outputs[0].items[0].valueBytes.buffer).toBeInstanceOf(
			Uint8Array,
		);

		expect(Kind8.outputs[0].items[0].value).toBeUndefined();

		expect(
			Call.Args[1].value.rawEvents[1].outputItems[0].valueBytes.buffer,
		).toBeInstanceOf(Uint8Array);

		expect(Call.Args[1].value.rawEvents[2]).toEqual({
			cell: { handle: 1 },

			kind: 1,
		});

		expect(Call.Args[2]).toBe(true);

		expect(Call.Args[3]).toEqual({ metadata: { id: "m" } });
	});

	it("notebook ModelChange outputs revive valueBytes and forward metadata", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"ExtHostNotebookDocuments$acceptModelChanged",

			JSON.stringify([
				{ $mid: 1, external: "file:///nb.ipynb" },

				{
					value: {
						rawEvents: [
							{
								changes: [
									[
										0,
										0,
										[
											{
												outputs: [
													{
														items: [
															{
																mime: "text/plain",
																value: "aGk=",
															},
														],
													},
												],
											},
										],
									],
								],
								kind: 1,
							},
							{ changes: [[0, 1]], kind: 2 },
						],
						versionId: 9,
					},
				},

				true,

				{ metadata: { id: "m15" } },
			]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			["ExtHostNotebookDocuments.$acceptModelChanged"],
		);

		const Call = RPC.Calls[0]!;

		expect(Call.Args[0]).toEqual({
			authority: "",

			fragment: "",

			path: "/nb.ipynb",

			query: "",

			scheme: "file",
		});

		expect(Call.Args[1].value.versionId).toBe(9);

		const Kind1 = Call.Args[1].value.rawEvents[0];

		expect(Kind1.kind).toBe(1);

		const Cell = Kind1.changes[0][2][0];

		expect(Cell.outputs[0].items[0].valueBytes.buffer).toBeInstanceOf(
			Uint8Array,
		);

		expect(Cell.outputs[0].items[0].value).toBeUndefined();

		expect(Call.Args[1].value.rawEvents[1]).toEqual({
			changes: [[0, 1]],

			kind: 2,
		});

		expect(Call.Args[2]).toBe(true);

		expect(Call.Args[3]).toEqual({ metadata: { id: "m15" } });
	});

	it("document.willSave routes notebook payloads to the notebook save participant", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"document.willSave",

			JSON.stringify({
				notebook: true,

				reason: 1,

				uri: {
					authority: "",

					external: "file:///work/a.ipynb",

					fsPath: "/work/a.ipynb",

					path: "/work/a.ipynb",

					scheme: "file",
				},
			}),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			["ExtHostNotebookDocumentSaveParticipant.$participateInSave"],
		);

		expect(RPC.Calls[0]!.Args[0].path).toBe("/work/a.ipynb");

		expect(RPC.Calls[0]!.Args[1]).toBe(1);

		expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

		RPC.Calls.length = 0;

		await Reverse.Notification(
			"document.willSave",

			JSON.stringify({
				reason: 1,

				uri: {
					authority: "",

					external: "file:///work/a.ts",

					fsPath: "/work/a.ts",

					path: "/work/a.ts",

					scheme: "file",
				},
			}),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			["ExtHostDocumentSaveParticipant.$participateInSave"],
		);

		expect(RPC.Calls[0]!.Args[0].path).toBe("/work/a.ts");

		expect(RPC.Calls[0]!.Args).toHaveLength(2);
	});

	it("language-feature paste, drop, hierarchy and lifecycle routes rebuild arguments", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const URI = (Path: string) => ({
			authority: "",

			fragment: "",

			path: Path,

			query: "",

			scheme: "file",
		});

		await Reverse.Request(
			"$providePasteEdits",

			JSON.stringify([
				5,

				9,

				{ $mid: 1, external: "file:///a.ts" },

				[{ range: {} }],

				{ items: [{ id: 1 }] },

				{ triggerKind: 1 },
			]),
		);

		await Reverse.Request(
			"$provideDocumentOnDropEdits",

			JSON.stringify([
				5,

				4,

				{ $mid: 1, external: "file:///b.ts" },

				{ character: 2, line: 1 },

				{ items: [{ id: 2 }] },
			]),
		);

		await Reverse.Request(
			"$provideCallHierarchyIncomingCalls",

			JSON.stringify([5, "session-1", "item-1"]),
		);

		await Reverse.Request(
			"$provideTypeHierarchySubtypes",

			JSON.stringify([5, { itemId: "item-2", sessionId: "session-2" }]),
		);

		await Reverse.Notification(
			"$releaseDocumentSemanticTokens",

			JSON.stringify([5, "result-1"]),
		);

		await Reverse.Request(
			"$resolvePasteEdit",

			JSON.stringify([5, "edit-1"]),
		);

		await Reverse.Notification(
			"$releasePasteEdits",

			JSON.stringify([5, "edit-1"]),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostLanguageFeatures.$providePasteEdits",

				"ExtHostLanguageFeatures.$provideDocumentOnDropEdits",

				"ExtHostLanguageFeatures.$provideCallHierarchyIncomingCalls",

				"ExtHostLanguageFeatures.$provideTypeHierarchySubtypes",

				"ExtHostLanguageFeatures.$releaseDocumentSemanticTokens",

				"ExtHostLanguageFeatures.$resolvePasteEdit",

				"ExtHostLanguageFeatures.$releasePasteEdits",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([
			5,

			9,

			URI("/a.ts"),

			[{ range: {} }],

			{ items: [{ id: 1 }] },

			{ triggerKind: 1 },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			5,

			4,

			URI("/b.ts"),

			{ column: 2, lineNumber: 1 },

			{ items: [{ id: 2 }] },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[2]!.Args).toEqual([
			5,

			"session-1",

			"item-1",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[3]!.Args).toEqual([
			5,

			"session-2",

			"item-2",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[4]!.Args).toEqual([5, "result-1"]);

		expect(RPC.Calls[5]!.Args).toEqual([
			5,

			"edit-1",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[6]!.Args).toEqual([5, "edit-1"]);
	});

	it("low-frequency callbacks reach the vanilla ExtHost proxies", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$setVisibleChannel",

			JSON.stringify({ channelId: "out" }),
		);

		await Reverse.Notification(
			"ExtHostStatusBar$acceptStaticEntries",

			JSON.stringify([{ entryId: "a" }]),
		);

		await Reverse.Notification(
			"$onMissingCsp",

			JSON.stringify([7, "ext.id"]),
		);

		await Reverse.Notification(
			"$onDidChangeActiveNativeWindowHandle",

			JSON.stringify("abc"),
		);

		await Reverse.Notification(
			"$acceptWorkspaceFolderLocations",

			JSON.stringify([[{ folder: { path: "/w" }, locations: [] }]]),
		);

		await Reverse.Notification(
			"$handleTextSearchResult",

			JSON.stringify([{ resource: { path: "/a" }, results: [] }, 3]),
		);

		await Reverse.Notification(
			"$onDidStartTaskProblemMatchers",

			JSON.stringify({ execution: { id: "t" } }),
		);

		await Reverse.Notification(
			"ExtHostTaskService$onDidEndTaskProblemMatchers",

			JSON.stringify([{ execution: { id: "t" }, hasErrors: true }]),
		);

		await Reverse.Request(
			"$provideShare",

			JSON.stringify([4, { id: "s" }]),
		);

		await Reverse.Request(
			"$provideCanonicalUri",

			JSON.stringify([{ path: "/a" }, "git"]),
		);

		await Reverse.Request(
			"$resolveTask",

			JSON.stringify([5, { name: "t" }]),
		);

		await Reverse.Request(
			"$resolveVariables",

			JSON.stringify([
				{ path: "/w" },

				{ process: { name: "x" }, variables: ["${a}"] },
			]),
		);

		await Reverse.Request(
			"$findExecutable",

			JSON.stringify(["node", "/w", ["/bin"]]),
		);

		await Reverse.Request("$jsonTasksSupported", JSON.stringify([]));

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostOutputService.$setVisibleChannel",

				"ExtHostStatusBar.$acceptStaticEntries",

				"ExtHostWebviews.$onMissingCsp",

				"ExtHostWindow.$onDidChangeActiveNativeWindowHandle",

				"ExtHostWorkspace.$acceptWorkspaceFolderLocations",

				"ExtHostWorkspace.$handleTextSearchResult",

				"ExtHostTask.$onDidStartTaskProblemMatchers",

				"ExtHostTask.$onDidEndTaskProblemMatchers",

				"ExtHostShare.$provideShare",

				"ExtHostWorkspace.$provideCanonicalUri",

				"ExtHostTask.$resolveTask",

				"ExtHostTask.$resolveVariables",

				"ExtHostTask.$findExecutable",

				"ExtHostTask.$jsonTasksSupported",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual(["out"]);

		expect(RPC.Calls[1]!.Args).toEqual([[{ entryId: "a" }]]);

		expect(RPC.Calls[2]!.Args).toEqual([7, "ext.id"]);

		expect(RPC.Calls[3]!.Args).toEqual(["abc"]);

		expect(RPC.Calls[4]!.Args).toEqual([
			[{ folder: { path: "/w" }, locations: [] }],
		]);

		expect(RPC.Calls[5]!.Args).toEqual([
			{ resource: { path: "/a" }, results: [] },

			3,
		]);

		expect(RPC.Calls[6]!.Args).toEqual([{ execution: { id: "t" } }]);

		expect(RPC.Calls[7]!.Args).toEqual([
			{ execution: { id: "t" }, hasErrors: true },
		]);

		expect(RPC.Calls[8]!.Args).toEqual([
			4,

			{ id: "s" },

			CancellationTokenStub,
		]);

		expect(RPC.Calls[9]!.Args).toEqual([
			{ path: "/a" },

			"git",

			CancellationTokenStub,
		]);

		expect(RPC.Calls[10]!.Args).toEqual([5, { name: "t" }]);

		expect(RPC.Calls[11]!.Args).toEqual([
			{ path: "/w" },

			{ process: { name: "x" }, variables: ["${a}"] },
		]);

		expect(RPC.Calls[12]!.Args).toEqual(["node", "/w", ["/bin"]]);

		expect(RPC.Calls[13]!.Args).toEqual([]);
	});

	it("maps Sky tab input descriptors to vanilla TabInputKind DTOs", async () => {
		const RPC = FakeRPC();

		await CreateReverse(RPC, ExtHostContext).Notification(
			"$acceptTabsChanged",

			JSON.stringify({
				groups: [
					{
						groupId: "g1",

						isActive: true,

						tabs: [
							{
								id: "g1~diff",

								input: {
									kind: 2,

									modified: "file:///b.ts",

									original: "file:///a.ts",
								},

								isActive: true,

								isDirty: false,

								isPinned: false,

								isPreview: false,

								label: "a.ts <-> b.ts",

								uri: "file:///b.ts",
							},

							{
								id: "g1~terminal",

								input: { kind: 8 },

								isActive: false,

								isDirty: false,

								isPinned: false,

								isPreview: false,

								label: "Terminal",

								uri: "",
							},

							{
								id: "g1~unknown",

								input: { kind: 0 },

								isActive: false,

								isDirty: false,

								isPinned: false,

								isPreview: false,

								label: "Unknown",

								uri: "file:///u.ts",
							},

							{
								id: "g1~legacy",

								isActive: false,

								isDirty: false,

								isPinned: false,

								isPreview: false,

								label: "Legacy",

								uri: "file:///legacy.ts",
							},
						],

						viewColumn: 0,
					},
				],
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostEditorTabs");

		expect(RPC.Calls[0]!.Method).toBe("$acceptEditorTabModel");

		const DTOs = RPC.Calls[0]!.Args[0][0].tabs;

		expect(DTOs[0].input).toEqual({
			kind: 2,

			modified: {
				authority: "",

				fragment: "",

				path: "/b.ts",

				query: "",

				scheme: "file",
			},

			original: {
				authority: "",

				fragment: "",

				path: "/a.ts",

				query: "",

				scheme: "file",
			},
		});

		expect(DTOs[1].input).toEqual({ kind: 8 });

		expect(DTOs[2].input).toEqual({ kind: 0 });

		expect(DTOs[3].input).toEqual({
			kind: 1,

			uri: {
				authority: "",

				fragment: "",

				path: "/legacy.ts",

				query: "",

				scheme: "file",
			},
		});
	});
});
