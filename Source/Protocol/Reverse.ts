/**
 * # Cocoon/Source/Protocol/Reverse.ts: Mountain/Sky reverse calls into the vanilla extension host.
 *
 * @module Protocol/Reverse
 *
 * ## Contract
 *
 * - `ReverseNotifications` / `ReverseRequests`: tables keyed by the Mountain
 *   method name (the string Sky passes to `cocoon:notify` / `cocoon:request`)
 *   mapping each method to the `ExtHostContext` shape and `$` method on the
 *   hosted vanilla extension host:
 *   - `webview.message` -> `ExtHostWebviews.$onMessage(handle, JSON, { value: [] })`.
 *   - `webview.dispose` -> `ExtHostWebviewPanels.$onDidDisposeWebviewPanel(handle)`
 *     for panel payloads, or `ExtHostWebviewViews.$disposeWebviewView(handle)`
 *     for payloads carrying `viewId`.
 *   - `webview.viewState` -> `ExtHostWebviewPanels.$onDidChangeWebviewPanelViewStates({ [handle]: { active, visible, position } })`
 *     for panel payloads (`viewColumn` is 1-based and converted to the 0-based
 *     `position` the ext host expects), or
 *     `ExtHostWebviewViews.$onDidChangeWebviewViewVisibility(handle, visible)`
 *     for view payloads (`viewId` present).
 *   - `webview.resolveView` -> `ExtHostWebviewViews.$resolveWebviewView(handle, viewId, title, state, cancellationTokenStub)`.
 *   - `progress.cancel` -> `ExtHostProgress.$acceptProgressCanceled(handle)`;
 *     Sky's stringified numeric handles are coerced back to numbers.
 *   - `configuration.changed` -> `ExtHostConfiguration.$acceptConfigurationChanged(configuration, change)`
 *     with the normalized vanilla `IConfigurationInitData` and
 *     `IConfigurationChange` (`{ keys, overrides }`). The payload is
 *     `{ configuration, change }` (also accepts `data` or a bare configuration
 *     object); the last accepted configuration is remembered on the state.
 *   - `configuration.change` -> legacy keys-only senders whose provider write
 *     already sent the full `configuration.changed`: a payload carrying full
 *     configuration data is applied like `configuration.changed`, a keys-only
 *     payload is acknowledged without a second `$acceptConfigurationChanged`.
 *   - `$deltaWorkSpaceFolders` -> `ExtHostWorkspace.$acceptWorkspaceData(workspace, 1)`
 *     (mode 1 = `WorkbenchMode.Editor`, matching `Drive`'s
 *     `$initializeWorkspace` mode). A payload carrying the `workspace` field
 *     uses it directly (folder/configuration URIs normalized to component
 *     records); otherwise the `{ added, removed }` delta is applied to the
 *     workspace seeded once from `LAND_INIT_DATA_FILE`.
 *   - `$activateByEvent` (request) -> `ExtHostExtensionService.$activateByEvent(event, kind)`
 *     for Mountain's lazy-activation requests (`{ activationEvent }`, a bare
 *     string or a positional string; `activationKind` defaults to `0` =
 *     `ActivationKind.Normal`).
 *   - `$deltaExtensions` (request) -> `ExtHostExtensionService.$deltaExtensions(delta)`
 *     for Mountain's `{ toAdd, toRemove }` payloads: extension descriptions
 *     are normalized (`NormalizeExtension`), `addActivationEvents` /
 *     `myToAdd` / `myToRemove` are synthesized when absent, and a full vanilla
 *     `IExtensionDescriptionDelta` is passed through.
 *   - `tree.handleDrag` (request) ->
 *     `ExtHostTreeViews.$handleDrag(sourceViewId, sourceTreeItemHandles, operationUuid, CancellationTokenStub)`.
 *     `sourceTreeItemHandles` defaults to `[]`; a missing `sourceViewId` or
 *     `operationUuid` is an explicit `InvalidArgument` error.
 *   - `tree.handleDrop` (request) ->
 *     `ExtHostTreeViews.$handleDrop(destinationViewId, requestId, treeDataTransfer, targetHandle, CancellationTokenStub, operationUuid, sourceViewId, sourceTreeItemHandles)`.
 *     `treeDataTransfer` defaults to `{ items: [] }`; `targetHandle`,
 *     `operationUuid`, `sourceViewId` and `sourceTreeItemHandles` are optional
 *     and forwarded as the ext host's optional trailing arguments.
 *   - `tree.releaseDragOperation` (notification) ->
 *     `ExtHostTreeViews.$releaseDragOperation(operationUuid)`.
 *   - `scm.provideOriginalResource` (request) ->
 *     `ExtHostSCM.$provideOriginalResource(handle, uri, CancellationTokenStub)`;
 *     the URI is normalized with `NormalizeUri` so string, `{ external }` and
 *     URI-component payloads reach `URI.revive` correctly.
 *   - `scm.provideHistoryItems` (request) ->
 *     `ExtHostSCM.$provideHistoryItems(handle, options, CancellationTokenStub)`.
 *   - `scm.provideArtifactGroups` (request) ->
 *     `ExtHostSCM.$provideArtifactGroups(handle, CancellationTokenStub)`.
 *   - `scm.provideArtifacts` (request) ->
 *     `ExtHostSCM.$provideArtifacts(handle, group, CancellationTokenStub)`.
 *   - `scm.validateInput` (request) ->
 *     `ExtHostSCM.$validateInput(handle, value, cursorPosition)`.
 *   - `webview.deserialize` (request) ->
 *     `ExtHostWebviewPanels.$deserializeWebviewPanel(handle, viewType, initData, position)`
 *     for restored webview panels; `position` defaults to `0`.
 *   - `ExtHostCustomEditors$onSaveCustomDocument` (request) ->
 *     `ExtHostCustomEditors.$onSave(resourceComponents, viewType, CancellationTokenStub)`.
 *     Mountain's legacy `[identifier, tokenId]` payload is normalized (the
 *     identifier's `resource` is passed through `NormalizeUri`).
 *   - `ExtHostCustomEditors$resolveCustomEditor` (notification) ->
 *     `ExtHostCustomEditors.$resolveCustomEditor(resource, handle, viewType, initData, position, CancellationTokenStub)`.
 *     Mountain's legacy `[resource, viewType, handle]` payload is reordered to
 *     the ext-host argument order and a minimal `initData` is synthesized when
 *     absent.
 *   - `debug.focusStackFrame` (request) ->
 *     `ExtHostDebugService.$acceptStackFrameFocus(focusDto)` with `{ focus }`,
 *     `{ focusDto }` or a bare focus object; a null/absent focus clears the
 *     active stack item.
 *   - `decorations.provide` (request) ->
 *     `ExtHostDecorations.$provideDecorations(handle, requests, CancellationTokenStub)`
 *     for every decoration-provider handle captured by `Protocol/Relay` (or the
 *     payload's `handles`), merging the per-handle results. Requests accept
 *     `{ requests: [{ id, uri }] }`, `{ uris: [...] }` or a bare array; the
 *     handle list falls back to probing handles `0..15` when the ext host has
 *     not yet relayed a registration.
 *   - `uri.handle` (request) ->
 *     `ExtHostUrls.$handleExternalUri(handle, uri)`. The handle comes from the
 *     payload's `handle` or is resolved from the Relay-captured registration
 *     matching `extensionId`/`authority` (falling back to the URI authority).
 *     A URI that is a bare string or `{ uri }` is normalized with `NormalizeUri`.
 *   - `test.runTests` (request) -> `ExtHostTesting.$runControllerTests(requests, CancellationTokenStub)`;
 *     `test.refreshTests` -> `$refreshTests(controllerId, CancellationTokenStub)`;
 *     `test.syncTests` -> `$syncTests()`;
 *     `test.configureRunProfile` -> `$configureRunProfile(controllerId, profileId)`;
 *     `test.startContinuousRun` -> `$startContinuousRun(requests, CancellationTokenStub)`;
 *     `test.expandTest` -> `$expandTest(testId, levels)`;
 *     `test.getRelatedCode` -> `$getCodeRelatedToTest(testId, CancellationTokenStub)`.
 *     Request payloads accept `{ requests }`, a bare request array or the single
 *     request object.
 *   - `test.poll` (request) -> `{ events }` from `WaitForTestEvents(timeoutMs)`
 *     (controller registrations, unregistrations, run-profile publish/update/
 *     remove and `publishDiff` batches captured by `Protocol/Relay`),
 *     long-polling up to 20 s.
 *   - `quickInput.poll` (request) -> `{ events }` from
 *     `WaitForQuickInputEvents(timeoutMs)` (one-shot `show`/`items`/`error`/
 *     `input` and live `createOrUpdate`/`dispose` events captured by
 *     `Protocol/Relay`), long-polling up to 20 s.
 *   - `quickInput.resolveShow` (request) resolves a pending `$show` with the
 *     selected handle(s) (`null` cancels); `quickInput.resolveInput` resolves a
 *     pending `$input` with the entered value (`null`/absent cancels).
 *   - `quickInput.validate` (request) -> `ExtHostQuickOpen.$validateInput(value)`.
 *   - `quickInput.onDidAccept`, `quickInput.onDidChangeValue`,
 *     `quickInput.onDidHide`, `quickInput.onDidTriggerButton`,
 *     `quickInput.onDidChangeActive`, `quickInput.onDidChangeSelection`,
 *     `quickInput.onDidTriggerItemButton` and `quickInput.onItemSelected`
 *     (notifications) -> the matching `ExtHostQuickOpen.$onDid*` /
 *     `$onItemSelected` method.
 *   - `$provide*` / `$prepare*` language-feature requests (Mountain's
 *     `Environment/LanguageFeatureProvider/FeatureMethods/InvokeProvider.rs`
 *     method table) -> `ExtHostLanguageFeatures.<proxy>` with Mountain's
 *     `[handle, ...]` argument array rebuilt to the vanilla signature: the
 *     tagged URI `{ external, $mid: 1 }` is normalized to URI components so
 *     the ext host's `URI.revive` receives `scheme`/`path`, positions sent as
 *     `{ line, character }` or `{ Character, Line }` are rewritten to
 *     `{ lineNumber, column }`, missing contexts become `undefined` (hover)
 *     or `{}` (completion, signature help, references, code actions, inline
 *     values, inline completions, structural diff, folding), and every call
 *     ends with `CancellationTokenStub`. `$prepareCallHierarchyItems` /
 *     `$prepareTypeHierarchyItems` map to `$prepareCallHierarchy` /
 *     `$prepareTypeHierarchy`; `$provideFileDecoration` maps to
 *     `ExtHostDecorations.$provideDecorations(handle, [{ id, uri }], token)`
 *     and unwraps `[propagate, tooltip, badge, color]` into
 *     `{ propagate, tooltip, badge, color }`; semantic-token replies (VSBuffer
 *     encoded DTOs) are decoded to `{ id, type: "full", data: number[] }` or
 *     `{ id, type: "delta", deltas }`. `$provideCallHierarchyIncomingCalls` /
 *     `$provideCallHierarchyOutgoingCalls` and
 *     `$provideTypeHierarchySupertypes` / `$provideTypeHierarchySubtypes` are
 *     mapped for `[handle, sessionId, itemId]` (or an item DTO carrying
 *     `_sessionId`/`_itemId`).
 *   - Model/document notifications -> `ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta`
 *     (`$acceptModelAdded` / `$acceptModelRemoved`),
 *     `ExtHostDocuments.$acceptModelChanged(uri, event, isDirty)` and
 *     `$acceptModelSaved(uri)`. Full-content `$acceptModelChanged`
 *     (`changes: []`, `content`) is converted to a full-document change using
 *     the line mirror kept on `ReverseState.Documents`.
 *   - `document.willSave` -> `ExtHostDocumentSaveParticipant.$participateInSave(uri, reason)`.
 *   - File-operation notifications (`$acceptDidCreateFiles` /
 *     `$acceptDidDeleteFiles` / `$acceptDidRenameFiles`) ->
 *     `ExtHostFileSystemEventService.$onDidRunFileOperation(operation, files)`
 *     with `FileOperation.CREATE` (0), `DELETE` (1) and `MOVE` (2) and vanilla
 *     `{ target }` / `{ source, target }` entries.
 *   - `$onDidReceiveMessage` -> `ExtHostWebviews.$onMessage(handle, JSON, { value: [] })`;
 *     `$acceptActiveColorTheme` -> `ExtHostTheming.$onColorThemeChange(type)`
 *     (kind 1/3/4 -> `light`/`hcDark`/`hcLight`, else `dark`).
 *   - Terminal notifications -> `ExtHostTerminalService`
 *     (`$acceptTerminalProcessData`, `$acceptTerminalOpened`,
 *     `$acceptTerminalClosed`, `$acceptActiveTerminalChanged`,
 *     `$acceptTerminalInteraction`, `$acceptDidExecuteCommand`) and
 *     `ExtHostTerminalShellIntegration` (`$shellIntegrationChange`, `$cwdChange`,
 *     `$shellExecutionStart`, `$shellExecutionEnd`); `$acceptTerminalProcessExit`
 *     maps to `$acceptTerminalClosed(id, undefined, undefined)`.
 *   - Task notifications (`ExtHostTaskService$onDidStartTask`,
 *     `$onDidStartTaskProcess`, `$onDidEndTaskProcess`, `$onDidEndTask`) ->
 *     `ExtHostTask` (`$onDidStartTask`, `$onDidStartTaskProcess`,
 *     `$onDidEndTaskProcess`, `$OnDidEndTask` — note the capital `O` on the
 *     vanilla end-task method); single-element process payloads are unwrapped.
 *   - Authentication notifications/requests -> `ExtHostAuthentication`:
 *     `$onDidChangeAuthenticationSessions(id, label, filter)` for
 *     `$onDidChangeAuthenticationSessions`, and
 *     `ExtHostAuthentication$getSession` / `ExtHostAuthentication$getAccounts`
 *     call vanilla `$getSessions(providerId, scopes, options)` (returning the
 *     first session, or accounts derived from the sessions).
 *   - Debug session notifications (`ExtHostDebug$onDidStartDebugSession` /
 *     `ExtHostDebug$onDidTerminateDebugSession`) ->
 *     `ExtHostDebugService.$acceptDebugSessionStarted` /
 *     `$acceptDebugSessionTerminated`. `ExtHostDebug$resolveDebugConfiguration`
 *     -> `$resolveDebugConfiguration(handle, folderUri, configuration, CancellationTokenStub)`
 *     and `ExtHostDebug$createDebugAdapterDescriptor` ->
 *     `$provideDebugAdapter(handle, sessionDto)` require numeric
 *     provider/factory handles that Mountain does not send yet.
 *   - Tree interaction notifications (`$treeView:selectionChanged`,
 *     `$treeView:collapseElement`, `$treeView:expandElement`,
 *     `$treeView:visibilityChanged`) -> `ExtHostTreeViews.$setSelectionAndFocus`,
 *     `$setExpanded(viewId, handle, false/true)` and
 *     `$setVisible(viewId, visible)`.
 *   - Tree child requests (`$provideTreeChildren` -> `{ items }`,
 *     `ExtHostTreeView$getChildren` -> array) call
 *     `ExtHostTreeViews.$getChildren(viewId, [handle]?)` and adapt the vanilla
 *     tuple reply (`[[index, ...items]]`) to Mountain's
 *     `{ handle, label, isCollapsed, collapsibleState, icon, ... }` items.
 *   - `ExtHostStatusBar$ProvideStatusbarTooltip` ->
 *     `ExtHostStatusBar.$provideTooltip(entryId, CancellationTokenStub)`;
 *     `ExtHostCommands$ExecuteContributedCommand` ->
 *     `ExtHostCommands.$executeContributedCommand(id, ...args)`.
 *   - `$provideTextDocumentContent` ->
 *     `ExtHostDocumentContentProviders.$provideTextDocumentContent(handle, uri)`;
 *     Mountain currently sends only `[uriComponents]` (no handle), so that
 *     legacy payload answers `Cocoon:Reverse:MissingHandle:$provideTextDocumentContent`.
 * - `CreateReverse(RPC, ExtHostContext) -> ReverseDispatcher` builds a
 *   stateful dispatcher: `Request(Method, Parameters)` returns the JSON text
 *   for `GenericResponse.Result`, `Notification(Method, Parameters)` resolves
 *   after the proxy call. `DispatchRequest(State, Method, Parameters)` /
 *   `DispatchNotification(State, Method, Parameters)` are the same dispatchers
 *   over an explicit state.
 * - `Parameters` is the JSON text from the gRPC handler; `ParseParameters`
 *   parses it (empty/whitespace -> `undefined`, invalid JSON ->
 *   `GrpcError(InvalidArgument, "Cocoon:Reverse:InvalidJson:<method>")`).
 * - Unknown methods throw `GrpcError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")`
 *   or `GrpcError(Unimplemented, "Cocoon:Reverse:UnmappedNotification:<method>")`.
 *   Known-method failures are wrapped as
 *   `GrpcError(Internal, "Cocoon:Reverse:Failed:<method>:<detail>")`.
 * - View visibility/dispose that arrives before `webview.resolveView` is
 *   remembered per handle and applied after `$resolveWebviewView` succeeds, so
 *   Sky's immediate `visible: true` notification never races the resolver.
 * - `extensionHostMessage` is not mapped here; `Main.ts` forwards it raw to the
 *   ext-host sink before consulting this dispatcher.
 *
 * ## Limits
 *
 * - Covers Sky's `cocoon:notify`/`cocoon:request` methods (`webview.*`,
 *   `progress.cancel`, `tree.*`, `scm.*`, `debug.focusStackFrame`,
 *   `quickInput.*`, `decorations.provide`, `uri.handle`, `test.*`), Mountain's
 *   configuration, workspace, model/document, file-operation, terminal, task,
 *   debug-session, authentication, status-bar, command and tree-interaction
 *   calls, the extension-host control requests (`$activateByEvent`,
 *   `$deltaExtensions`) and the `$provide*`/`$prepare*` language-feature
 *   families.
 * - Mountain legacy shim names with no vanilla ext-host method stay unmapped
 *   and answer explicit `Unmapped*` errors: `$shutdown`, `extensionHost.close`,
 *   `extensionHost.reload`, `$fileWatcher:event`, `$acceptDiagnosticsChanged`,
 *   `$acceptCommandExecuted`, `$acceptVisibleEditorsChanged`,
 *   `$acceptTabsChanged`, `$acceptVisibleRangesChanged`,
 *   `$acceptTextEditorOptionsChanged`,
 *   `$acceptTextEditorDiffInformationChanged`,
 *   `$acceptTextEditorViewColumnChanged`,
 *   `window.didChangeTextEditorSelection`, `window.didChangeActiveTextEditor`,
 *   `ExtHostTreeView$getTreeItem`,
 *   `ExtHostWebviewPanels$serializeAllWebviewPanels`,
 *   `ExtHostWebviewPanels$deserializeWebviewPanel`,
 *   `ExtHostTaskService$fetchTasks` / `$executeTask` / `$terminateTask`,
 *   `ExtHostTesting$runTests`, `ExtHostDebug$sendDAPRequest`, and Wind's
 *   Node-tier channel methods (`commands:execute`, `localPty:start`,
 *   `url:openExternal`, `scm:*`, `debug:*`, `tasks:*`, `auth:*`).
 * - `fs.stat` / `fs.readdir` / `fs.readFile` / `fs.writeFile` / `fs.mkdir` /
 *   `fs.delete` / `fs.rename` / `fs.copy` (Mountain's remote file-system
 *   provider bridge) -> `ExtHostFileSystem.$stat`/`$readdir`/`$readFile`/
 *   `$writeFile`/`$mkdir`/`$delete`/`$rename`/`$copy` with `{ handle,
 *   resource | oldUri/newUri, options }`. `fs.readFile` encodes the ext host's
 *   `VSBuffer` reply as `{ buffer: "<base64>" }`; `fs.writeFile` decodes
 *   `content` base64 into a real `VSBuffer` loaded from the Rest output so the
 *   ext-host `RPCProtocol` serializes it as an `ArgType.VSBuffer`.
 *   `ExtHostFileSystemInfo.$acceptProviderInfos` is not called by Mountain, so
 *   no route is registered for it.
 * - Decoration and URI provider handles are only known after the ext host
 *   relays its registration through `Protocol/Relay`; `decorations.provide`
 *   falls back to probing handles `0..15`, while `uri.handle` without a handle
 *   or a matching captured registration throws `Cocoon:Reverse:MissingHandle`.
 * - Decoration change notifications (`MainThreadDecorationsShape.$onDidChange`)
 *   are not pushed to Sky by this table; Sky refreshes its provider on
 *   file/SCM/document events and may call `decorations.provide` again.
 * - `test.poll` returns raw serialized diff ops from `publishDiff`; the Sky
 *   bridge owns reviving them for `ITestService.publishDiff`.
 * - Webview messages are JSON-serialized with an empty buffer list; ArrayBuffer
 *   payloads cannot survive the Tauri JSON boundary.
 * - The `$resolveWebviewView` cancellation token is a minimal stub accepted by
 *   `CancellationToken.isCancellationToken`; the RPC protocol converts it into
 *   a real token on the ext-host side, but no cancellation is forwarded.
 * - `webview.resolveView` title defaults to `""` and state to `undefined` when
 *   absent from the payload (Sky sends only `handle` and `viewId`).
 * - A keys-only `configuration.change` payload is acknowledged without calling
 *   the ext host: the same provider write already sent the full
 *   `configuration.changed`, and a second accept would fire
 *   `onDidChangeConfiguration` twice for one change.
 * - `$deltaWorkSpaceFolders` without a `workspace` field can only be applied
 *   to a workspace seeded from `LAND_INIT_DATA_FILE`; with neither, added
 *   folders create a minimal untitled workspace and an empty delta is a no-op.
 * - `ExtHostCustomEditors$resolveCustomEditor` receives no `initData` from
 *   Mountain's legacy notification, so it synthesizes empty `contentOptions`
 *   and `options` and a `0` editor position; the extension still resolves the
 *   provider but the webview starts with no panel title/options.
 * - Language-feature coverage is the `$provide*`/`$prepare*` set in Mountain's
 *   `Provide_Method` table plus `$resolveRenameLocation`,
 *   `$provideFileDecoration`, `$prepareCallHierarchyItems` and
 *   `$prepareTypeHierarchyItems`. Current Mountain still sends the ambiguous
 *   fallback names `$provideCallHierarchy` and `$provideTypeHierarchy` for
 *   call/type hierarchy (the payload carries no incoming/outgoing or
 *   supertype/subtype direction), so those stay unmapped.
 * - `$provideTextDocumentContent` requires a provider handle that Mountain's
 *   `OpenDocument` does not send; the route answers `MissingHandle` until
 *   Mountain resolves the handle it received from `$registerTextContentProvider`.
 * - `ExtHostDebug$resolveDebugConfiguration` and
 *   `ExtHostDebug$createDebugAdapterDescriptor` require numeric
 *   `configProviderHandle` / `adapterFactoryHandle` values; Mountain currently
 *   sends `[debugType, configuration]`, so both answer `MissingHandle`.
 * - The `ReverseState.Documents` line mirror starts empty on a new dispatcher:
 *   a full-content `$acceptModelChanged` for a document that was never
 *   announced with `$acceptModelAdded` synthesizes a change over line 1 only.
 * - Mountain's position/range DTOs are documented zero-based while the ext
 *   host's wire `IPosition`/`IRange` converters subtract 1; this module
 *   rewrites key names only and does not add an offset, so a caller that sends
 *   zero-based values will be off by one until Mountain sends 1-based wire
 *   values.
 * - `$provideFileDecoration`'s reply is narrowed to the single requested URI:
 *   the ext host batches decorations per handle, so the route asks for one
 *   `{ id: "0", uri }` entry and returns only that entry's decoration.
 * - `tree.handleDrop` carries its cancellation token before the trailing
 *   optional arguments, so the vanilla RPC protocol does not upgrade the
 *   `CancellationTokenStub` to a real token; it reaches the ext host as a
 *   plain `{ isCancellationRequested: false }` object (the same non-final
 *   position the ext host's own main-thread caller uses).
 * - Tree drop-file bytes are not resolved here: `Relay.ts` maps
 *   `MainThreadTreeViewsShape/$resolveDropFileData` to
 *   `$tree:resolveDropFileData`, but Mountain still answers an empty payload
 *   until Sky exposes its request-id file cache (and the Relay result can carry
 *   a vanilla `VSBuffer`).
 * - State is per dispatcher (per ext-host connection); a new `CreateReverse`
 *   forgets pending view state, the cached configuration, the workspace and
 *   the mirrored document lines.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { GrpcError, GrpcStatus } from "./Server.js";

import {
	NormalizeConfigurationData,
	NormalizeExtension,
	NormalizeUri,
	ReadInitDataFile,
} from "./InitData.js";

import {
	DecorationProviderEntries,
	ResolveQuickInputInput,
	ResolveQuickInputShow,
	UriHandlerEntries,
	WaitForQuickInputEvents,
	WaitForTestEvents,
} from "./Relay.js";

import { ResolveOut } from "./Rest.js";

/**
 * Minimal cancellation token accepted by the vanilla `RPCProtocol`: it is
 * popped before argument serialization and replaced with a real
 * `CancellationTokenSource` token on the ext-host side.
 */
export const CancellationTokenStub = Object.freeze({
	isCancellationRequested: false,

	onCancellationRequested: () => ({ dispose: () => {} }),
});

/** Pending state for webview views that have not resolved yet. */
export interface ReverseState {

	readonly RPC: any;

	readonly ExtHostContext: any;

	/** Handles whose `$resolveWebviewView` call has succeeded. */
	readonly ResolvedViews: Set<string>;

	/** Visibility notifications that arrived before the view resolved. */
	readonly PendingVisibility: Map<string, boolean>;

	/** Dispose notifications that arrived before the view resolved. */
	readonly PendingDispose: Set<string>;

	/** Mirrored document lines per URI (for full-content `$acceptModelChanged`). */
	readonly Documents: Map<string, string[]>;

	/** Last configuration accepted by the ext host (or `undefined`). */
	Configuration: any;

	/** Cached vanilla `IWorkspaceData` (`null` when there is no workspace). */
	Workspace: any;

	/** Whether `Workspace` was seeded from the init-data file. */
	WorkspaceSeeded: boolean;
}

/** One reverse route from a Mountain method to an ext-host proxy call. */
export interface ReverseRoute {

	readonly Kind: "Notification" | "Request";

	/** `ExtHostContext` key or a selector for panel/view payloads. */
	readonly Shape: string | ((Payload: any) => string);

	/** `$` method on the selected proxy or a selector. */
	readonly Proxy: string | ((Payload: any) => string);

	/** Performs the proxy call and returns its result (ignored for notifications). */
	readonly Run: (Payload: any, State: ReverseState) => Promise<unknown> | unknown;
}

/** Resolves one `ExtHostContext` shape through `RPC.getProxy`. */
function ProxyOf(State: ReverseState, Shape: string): any {

	const Identifier = State.ExtHostContext?.[Shape];

	if (!Identifier) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Context:Missing:${Shape}`,
		);
	}

	return State.RPC.getProxy(Identifier);
}

/** Builds a route that calls one proxy method with `Build`'s arguments. */
function CallRoute(
	Kind: "Notification" | "Request",

	Shape: string,

	Proxy: string,

	Build: (Payload: any, State: ReverseState) => unknown[],
): ReverseRoute {

	return {
		Kind,

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const Target = ProxyOf(State, Shape);

			return Target[Proxy](...Build(Payload, State));
		},

		Shape,
	};
}

/** Parses the gRPC handler's JSON parameter text. */
export function ParseParameters(Parameters: string, Method: string): any {

	if (typeof Parameters !== "string" || Parameters.trim().length === 0) {
		return undefined;
	}

	try {
		return JSON.parse(Parameters);
	} catch {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidJson:${Method}`,
		);
	}
}

/** Extracts a non-empty webview handle from a payload. */
function HandleOf(Payload: any, Method: string): string | number {

	const Handle = Payload?.handle;

	if (
		(typeof Handle !== "string" && typeof Handle !== "number") ||
		(typeof Handle === "string" && Handle.length === 0) ||
		(typeof Handle === "number" && !Number.isFinite(Handle))
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
}

/** Whether a payload addresses a webview view (it carries `viewId`). */
function HasViewId(Payload: any): boolean {

	const ViewId = Payload?.viewId;

	return (
		(typeof ViewId === "string" || typeof ViewId === "number") &&
		String(ViewId).length > 0
	);
}

/** Extracts the view id from a payload (`viewId`, falling back to `viewType`). */
function ViewIdOf(Payload: any, Method: string): string {

	const ViewId = Payload?.viewId ?? Payload?.viewType;

	if (
		(typeof ViewId !== "string" && typeof ViewId !== "number") ||
		String(ViewId).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewId:${Method}`,
		);
	}

	return String(ViewId);
}

/** Extracts a required tree-view id (`Primary`, falling back to `viewId`). */
function TreeViewIdOf(Payload: any, Method: string, Primary: string): string {

	const Raw = Payload?.[Primary] ?? Payload?.viewId;

	if (
		(typeof Raw === "string" || typeof Raw === "number") &&
		String(Raw).length > 0
	) {
		return String(Raw);
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingViewId:${Method}`,
	);
}

/** Extracts a required drag-operation UUID. */
function OperationUuidOf(Payload: any, Method: string): string {

	const Raw = Payload?.operationUuid ?? Payload?.operationID ?? Payload?.uuid;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingOperationUuid:${Method}`,
	);
}

/** Normalizes an optional list of tree-item handles. */
function StringListOf(Value: any): string[] | undefined {

	if (!Array.isArray(Value)) return undefined;

	return Value.map((Each: any) =>
		typeof Each === "string" ? Each : String(Each ?? ""),
	).filter((Each: string) => Each.length > 0);
}

/** Extracts a required SCM handle, coercing numeric strings. */
function ScmHandleOf(Payload: any, Method: string): string | number {

	const Raw =
		Payload?.handle ?? Payload?.sourceControlHandle ?? Payload?.scmHandle;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) {
		return /^\d+$/.test(Raw) ? Number(Raw) : Raw;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
}

/** Extracts and normalizes a URI payload (`uri`, `uriComponents` or `resource`). */
function UriOf(Payload: any, Method: string): any {

	const Raw = Payload?.uri ?? Payload?.uriComponents ?? Payload?.resource;

	const Uri = NormalizeUri(Raw);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
}

/** Extracts a custom-document resource and view type for `$onSave`. */
function CustomEditorDocumentOf(
	Payload: any,
	Method: string,
): { Resource: any; ViewType: string } {

	const Identifier = Array.isArray(Payload)
		? Payload[0]
		: Payload?.document ?? Payload?.identifier ?? Payload;

	let ResourceRaw =
		Identifier?.resource ??
		Identifier?.uri ??
		Payload?.resource ??
		Payload?.uri;

	let ViewTypeRaw = Identifier?.viewType ?? Payload?.viewType;

	if (
		Array.isArray(Payload) &&
		ResourceRaw === undefined &&
		Payload[0] &&
		(typeof Payload[0] === "object" || typeof Payload[0] === "string")
	) {
		// Also accept the vanilla `[resourceComponents, viewType]` order.
		ResourceRaw = Payload[0];

		ViewTypeRaw = ViewTypeRaw ?? Payload[1];
	}

	const Resource = NormalizeUri(ResourceRaw);

	const ViewType = typeof ViewTypeRaw === "string" ? ViewTypeRaw : "";

	if (
		!Resource ||
		typeof Resource !== "object" ||
		typeof Resource.scheme !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingResource:${Method}`,
		);
	}

	if (!ViewType) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewType:${Method}`,
		);
	}

	return { Resource, ViewType };
}

/** Builds a minimal vanilla custom-editor `initData`. */
function CustomEditorInitDataOf(Value: any): any {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)
			? Value
			: {};

	const ContentOptions = Raw.contentOptions ?? Raw.webviewOptions;

	const Options = Raw.options ?? Raw.panelOptions;

	return {
		active: Raw.active === true,

		contentOptions:
			ContentOptions &&
			typeof ContentOptions === "object" &&
			!Array.isArray(ContentOptions)
				? ContentOptions
				: {},

		options:
			Options && typeof Options === "object" && !Array.isArray(Options)
				? Options
				: {},

		title: typeof Raw.title === "string" ? Raw.title : "",
	};
}

/** Normalizes a restored webview panel's `initData` for `$deserializeWebviewPanel`. */
function WebviewInitDataOf(Value: any): any {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)
			? Value
			: {};

	const PanelOptions = Raw.panelOptions ?? Raw.options;

	const WebviewOptions = Raw.webviewOptions ?? Raw.contentOptions;

	return {
		...Raw,

		active: Raw.active === true,

		panelOptions:
			PanelOptions &&
			typeof PanelOptions === "object" &&
			!Array.isArray(PanelOptions)
				? PanelOptions
				: {},

		title: typeof Raw.title === "string" ? Raw.title : "",

		webviewOptions:
			WebviewOptions &&
			typeof WebviewOptions === "object" &&
			!Array.isArray(WebviewOptions)
				? WebviewOptions
				: {},
	};
}

/** Extracts the custom-editor resolve arguments from Mountain's payload. */
function CustomEditorResolveOf(
	Payload: any,
	Method: string,
): {
	Resource: any;
	ViewType: string;
	Handle: string | number;
	InitData: any;
	Position: number;
} {

	let ResourceRaw: any;

	let ViewTypeRaw: any;

	let HandleRaw: any;

	let InitDataRaw: any;

	let PositionRaw: any;

	if (Array.isArray(Payload)) {
		ResourceRaw = Payload[0];

		ViewTypeRaw = Payload[1];

		HandleRaw = Payload[2];

		InitDataRaw = Payload[3];

		PositionRaw = Payload[4];
	} else {
		ResourceRaw = Payload?.resource ?? Payload?.uri;

		ViewTypeRaw = Payload?.viewType;

		HandleRaw =
			Payload?.handle ??
			Payload?.webviewHandle ??
			Payload?.webviewPanelHandle;

		InitDataRaw = Payload?.initData;

		PositionRaw = Payload?.position;
	}

	const Resource = NormalizeUri(ResourceRaw);

	const ViewType = typeof ViewTypeRaw === "string" ? ViewTypeRaw : "";

	if (
		!Resource ||
		typeof Resource !== "object" ||
		typeof Resource.scheme !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingResource:${Method}`,
		);
	}

	if (!ViewType) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewType:${Method}`,
		);
	}

	if (
		HandleRaw === undefined ||
		HandleRaw === null ||
		(typeof HandleRaw === "string" && HandleRaw.length === 0)
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	const Handle: string | number =
		typeof HandleRaw === "number" || typeof HandleRaw === "string"
			? HandleRaw
			: String(HandleRaw);

	const Position =
		typeof PositionRaw === "number" &&
		Number.isFinite(PositionRaw) &&
		PositionRaw >= 0
			? PositionRaw
			: 0;

	return {
		Handle,
		InitData: CustomEditorInitDataOf(InitDataRaw),
		Position,
		Resource,
		ViewType,
	};
}

/** Extracts the debug focus DTO (`undefined` clears the active stack item). */
function FocusDtoOf(Payload: any, Method: string): any {

	const Raw =
		Payload &&
		typeof Payload === "object" &&
		Object.prototype.hasOwnProperty.call(Payload, "focus")
			? Payload.focus
			: Payload &&
				  typeof Payload === "object" &&
				  Object.prototype.hasOwnProperty.call(Payload, "focusDto")
				? Payload.focusDto
				: Payload;

	if (Raw === null || Raw === undefined) return undefined;

	if (typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFocus:${Method}`,
		);
	}

	if (
		Raw.kind === undefined &&
		Raw.sessionId === undefined &&
		Raw.threadId === undefined &&
		Raw.frameId === undefined
	) {
		return undefined;
	}

	const SessionId =
		typeof Raw.sessionId === "string"
			? Raw.sessionId
			: typeof Raw.sessionId === "number"
				? String(Raw.sessionId)
				: "";

	const ThreadId = Number(Raw.threadId);

	const FrameId = Number(Raw.frameId);

	const Kind =
		Raw.kind === "thread"
			? "thread"
			: Raw.kind === "stackFrame"
				? "stackFrame"
				: undefined;

	if (!SessionId || !Number.isFinite(ThreadId) || ThreadId < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFocus:${Method}`,
		);
	}

	if (Kind === "thread") {
		return { kind: "thread", sessionId: SessionId, threadId: ThreadId };
	}

	if (
		Kind === "stackFrame" ||
		(Kind === undefined && Raw.frameId !== undefined)
	) {
		if (!Number.isFinite(FrameId) || FrameId < 0) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFocus:${Method}`,
			);
		}

		return {
			frameId: FrameId,
			kind: "stackFrame",
			sessionId: SessionId,
			threadId: ThreadId,
		};
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidFocus:${Method}`,
	);
}

/** Extracts a progress handle, coercing Sky's stringified numeric handles. */
function ProgressHandleOf(Payload: any, Method: string): string | number {

	const Raw = Payload?.handle ?? Payload?.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw;
	}

	if (typeof Raw !== "string" || Raw.length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return /^\d+$/.test(Raw) ? Number(Raw) : Raw;
}

/** Serializes one webview message for `$onMessage`'s JSON argument. */
function SerializeMessage(Message: unknown): string {

	try {
		const Text = JSON.stringify(Message);

		return Text === undefined ? "null" : Text;
	} catch {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:Message:Unserializable",
		);
	}
}

/** Computes the 0-based `EditorGroupColumn` for a panel view state. */
function PanelPosition(Payload: any): number {

	if (typeof Payload?.position === "number" && Payload.position >= 0) {
		return Payload.position;
	}

	if (typeof Payload?.viewColumn === "number" && Payload.viewColumn >= 1) {
		return Payload.viewColumn - 1;
	}

	return 0;
}

/** `WorkbenchMode.Editor`, the mode `Drive` passes to `$initializeWorkspace`. */
const WorkspaceMode = 1;

/** Extracts a full, normalized `IConfigurationInitData` from a payload. */
function ConfigurationDataOf(Payload: any): any {

	const Candidate =
		Payload?.configuration ??
		Payload?.data ??
		(Payload &&
		typeof Payload === "object" &&
		!Array.isArray(Payload) &&
		(Payload.defaults !== undefined ||
			Payload.userLocal !== undefined ||
			Payload.workspace !== undefined)
			? Payload
			: undefined);

	if (
		!Candidate ||
		typeof Candidate !== "object" ||
		Array.isArray(Candidate)
	) {
		return undefined;
	}

	return NormalizeConfigurationData(Candidate);
}

/** Extracts a vanilla `IConfigurationChange` (`{ keys, overrides }`). */
function ConfigurationChangeOf(Payload: any): {

	keys: any[];

	overrides: any[];
} {

	const Change = Payload?.change;

	const Keys = Array.isArray(Change?.keys)

		? Change.keys
		: Array.isArray(Payload?.keys)

			? Payload.keys
			: [];

	const Overrides = Array.isArray(Change?.overrides)

		? Change.overrides
		: Array.isArray(Payload?.overrides)

			? Payload.overrides
			: [];

	return { keys: [...Keys], overrides: [...Overrides] };
}

/** Normalizes one workspace folder wire entry (`{ index, name, uri }`). */
function NormalizeWorkspaceFolder(Folder: any): any {

	if (!Folder || typeof Folder !== "object") return Folder;

	return {
		...Folder,

		index: typeof Folder.index === "number" ? Folder.index : 0,

		name: typeof Folder.name === "string" ? Folder.name : "",

		uri: NormalizeUri(Folder.uri),
	};
}

/** Normalizes a vanilla `IWorkspaceData` payload (`null` when absent). */
function NormalizeWorkspaceData(Data: any): any {

	if (!Data || typeof Data !== "object" || Array.isArray(Data)) return null;

	const Workspace: any = { ...Data };

	Workspace.folders = Array.isArray(Workspace.folders)

		? Workspace.folders.map(NormalizeWorkspaceFolder)

		: [];

	if (typeof Workspace.configuration === "string") {
		Workspace.configuration = NormalizeUri(Workspace.configuration);
	}

	return Workspace;
}

/** Stable comparison key for a URI component record or string. */
function UriKey(Value: any): string {

	const Uri = NormalizeUri(Value);

	if (!Uri || typeof Uri !== "object") return String(Uri);

	return `${Uri.scheme ?? ""}://${Uri.authority ?? ""}${Uri.path ?? ""}`;
}

/** Returns the workspace cached on `State`, seeding it once from init data. */
function SeededWorkspace(State: ReverseState): any {

	if (!State.WorkspaceSeeded) {
		State.WorkspaceSeeded = true;

		try {
			const InitData = ReadInitDataFile();

			State.Workspace = NormalizeWorkspaceData(
				InitData?.workspace ?? null,
			);
		} catch {
			State.Workspace = null;
		}
	}

	return State.Workspace;
}

/** Computes the full `IWorkspaceData` for a `$deltaWorkSpaceFolders` payload. */
function WorkspaceDataOf(Payload: any, State: ReverseState): any {

	if (
		Payload &&
		Object.prototype.hasOwnProperty.call(Payload, "workspace")
	) {
		return NormalizeWorkspaceData(Payload.workspace);
	}

	const Current = SeededWorkspace(State);

	const Removed = new Set<string>(
		(Array.isArray(Payload?.removed) ? Payload.removed : []).map(
			(Folder: any) => UriKey(Folder?.uri),
		),
	);

	const Folders: any[] = (Array.isArray(Current?.folders)
		? Current.folders
		: []
	)
		.filter((Folder: any) => !Removed.has(UriKey(Folder?.uri)))
		.map((Folder: any) => ({ ...Folder }));

	const Existing = new Set<string>(
		Folders.map((Folder: any) => UriKey(Folder.uri)),
	);

	for (const Added of Array.isArray(Payload?.added)
		? Payload.added
		: []) {
		const Folder = NormalizeWorkspaceFolder(Added);

		const Key = UriKey(Folder?.uri);

		if (Existing.has(Key)) continue;

		Existing.add(Key);

		Folders.push(Folder);
	}

	Folders.forEach((Folder: any, Index: number) => {
		Folder.index = Index;
	});

	if (!Current && Folders.length === 0) return null;

	const Base = Current ?? {};

	return NormalizeWorkspaceData({
		...Base,

		configuration: Base.configuration ?? null,

		folders: Folders,

		id: Base.id ?? "",

		isUntitled: Base.isUntitled ?? true,

		name: Base.name ?? Folders[0]?.name ?? "",

		transient: Base.transient ?? false,
	});
}

/** Normalizes one extension identifier to `{ _lower, value }`. */
function NormalizeIdentifier(Each: any): any {

	if (typeof Each === "string") {
		return { _lower: Each.toLowerCase(), value: Each };
	}

	if (Each && typeof Each === "object") {
		const Value = String(Each.value ?? Each.Value ?? "");

		return {
			...Each,

			_lower: String(
				Each._lower ?? Each.Lower ?? Value.toLowerCase(),
			),

			value: Value,
		};
	}

	return Each;
}

/** Builds the vanilla `IExtensionDescriptionDelta` for `$deltaExtensions`. */
function ExtensionDeltaOf(Payload: any): any {

	const ToAdd = (Array.isArray(Payload?.toAdd)
		? Payload.toAdd
		: []
	).map(NormalizeExtension);

	const ToRemove = (Array.isArray(Payload?.toRemove)
		? Payload.toRemove
		: []
	).map(NormalizeExtension);

	const AddActivationEvents: Record<string, string[]> =
		Payload?.addActivationEvents &&
		typeof Payload.addActivationEvents === "object" &&
		!Array.isArray(Payload.addActivationEvents)

			? { ...Payload.addActivationEvents }

			: {};

	for (const Extension of ToAdd) {
		const Key = String(
			Extension?.identifier?._lower ??
				Extension?.identifier?.value ??
				"",
		).toLowerCase();

		if (Key && !Array.isArray(AddActivationEvents[Key])) {
			AddActivationEvents[Key] = Array.isArray(
				Extension?.activationEvents,
			)

				? Extension.activationEvents
				: [];
		}
	}

	const MyToAdd = Array.isArray(Payload?.myToAdd)

		? Payload.myToAdd.map(NormalizeIdentifier).filter(Boolean)

		: ToAdd.map((Extension: any) => Extension?.identifier).filter(
				Boolean,
			);

	const MyToRemove = Array.isArray(Payload?.myToRemove)

		? Payload.myToRemove.map(NormalizeIdentifier).filter(Boolean)

		: ToRemove.map((Extension: any) => Extension?.identifier).filter(
				Boolean,
			);

	return {
		addActivationEvents: AddActivationEvents,

		myToAdd: MyToAdd,

		myToRemove: MyToRemove,

		toAdd: ToAdd,

		toRemove: ToRemove,

		versionId: Number.isFinite(Payload?.versionId)

			? Payload.versionId
			: 0,
	};
}

/** Extracts the activation event from a `$activateByEvent` payload. */
function ActivationEventOf(Payload: any): string {

	const Event =
		typeof Payload === "string"
			? Payload
			: typeof Payload?.activationEvent === "string"
				? Payload.activationEvent
				: typeof Payload?.[0] === "string"
					? Payload[0]
					: undefined;

	if (!Event) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
		);
	}

	return Event;
}

/** Extracts the activation kind (`0` Normal, `1` Immediate; default `0`). */
function ActivationKindOf(Payload: any): number {

	const Kind =
		Payload && typeof Payload === "object"
			? Payload.activationKind
			: undefined;

	return typeof Kind === "number" && Number.isFinite(Kind) ? Kind : 0;
}

/** Extracts a decoration-provider batch from a `decorations.provide` payload. */
function DecorationRequestsOf(Payload: any): {
	Handles: number[];
	Requests: Array<{ id: number; uri: any }>;
} {

	const RawList: any[] = Array.isArray(Payload)
		? Payload
		: Array.isArray(Payload?.requests)
			? Payload.requests
			: Array.isArray(Payload?.uris)
				? Payload.uris
				: Payload?.uri
					? [Payload]
					: [];

	const Requests = RawList.map((Raw: any, Index: number) => {
		if (typeof Raw === "string") {
			return { id: Index, uri: NormalizeUri(Raw) };
		}

		const Id =
			typeof Raw?.id === "number" && Number.isFinite(Raw.id)
				? Raw.id
				: Index;

		return {
			id: Id,

			uri: NormalizeUri(Raw?.uri ?? Raw?.resource ?? Raw),
		};
	}).filter(
		(Request: any) =>
			Request.uri &&
			typeof Request.uri === "object" &&
			typeof Request.uri.scheme === "string",
	);

	const Handles = (
		Array.isArray(Payload?.handles) ? Payload.handles : []
	)
		.map((Handle: any) =>
			typeof Handle === "number" ? Handle : Number(Handle),
		)
		.filter((Handle: number) => Number.isFinite(Handle));

	return { Handles, Requests };
}

/** Extracts the long-poll timeout from a poll payload (capped at 20 s). */
function TimeoutOf(Payload: any): number {

	const Raw = Payload?.timeoutMs ?? Payload?.timeout ?? Payload?.timeoutMS;

	return typeof Raw === "number" && Number.isFinite(Raw)
		? Math.max(0, Math.min(Raw, 20000))
		: 15000;
}

/** Extracts a numeric quick-input session id. */
function SessionIdOf(Payload: any, Method: string): number {

	const Raw =
		Payload?.sessionId ??
		Payload?.sessionID ??
		Payload?.instance ??
		Payload?.requestId ??
		Payload?.requestID ??
		Payload?.id ??
		(Array.isArray(Payload) ? Payload[0] : undefined);

	const Id =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Id)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingSessionId:${Method}`,
		);
	}

	return Id;
}

/** Extracts a quick-input handle (numeric, `-1` is the back button). */
function QuickInputHandleOf(Payload: any, Method: string): number {

	const Raw =
		Payload?.handle ??
		Payload?.buttonHandle ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	const Handle =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Handle)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
}

/** Extracts a quick-input item handle. */
function QuickInputItemHandleOf(Payload: any, Method: string): number {

	const Raw =
		Payload?.itemHandle ??
		Payload?.item ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	const Handle =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Handle)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingItemHandle:${Method}`,
		);
	}

	return Handle;
}

/** Extracts the item-handle list from an active/selection change payload. */
function QuickInputHandlesOf(Payload: any): number[] {

	const Raw = Array.isArray(Payload)
		? Payload
		: (Payload?.handles ??
			Payload?.items ??
			(Array.isArray(Payload?.[1]) ? Payload[1] : []));

	return (Array.isArray(Raw) ? Raw : [])
		.map((Handle: any) =>
			typeof Handle === "number" ? Handle : Number(Handle),
		)
		.filter((Handle: number) => Number.isFinite(Handle));
}

/** Extracts a quick-input text value (bare string or `{ value }`). */
function QuickInputValueOf(Payload: any): string {

	if (typeof Payload === "string") return Payload;

	const Raw = Payload?.value ?? Payload?.input ?? Payload?.[0];

	return typeof Raw === "string" ? Raw : Raw === undefined ? "" : String(Raw);
}

/** Extracts the optional toggle checked state of a quick-input button. */
function QuickInputCheckedOf(Payload: any): boolean | undefined {

	return typeof Payload?.checked === "boolean" ? Payload.checked : undefined;
}

/** Normalizes a testing request payload into the ext-host request array. */
function TestRequestsOf(Payload: any): any[] {

	if (Array.isArray(Payload)) return Payload;

	if (Array.isArray(Payload?.requests)) return Payload.requests;

	if (Array.isArray(Payload?.reqs)) return Payload.reqs;

	if (Payload && typeof Payload === "object") return [Payload];

	return [];
}

/** Extracts a required test-controller id. */
function ControllerIdOf(Payload: any, Method: string): string {

	const Raw =
		Payload?.controllerId ??
		Payload?.controllerIdentifier ??
		Payload?.controllerID ??
		Payload?.id ??
		(typeof Payload === "string"
			? Payload
			: Array.isArray(Payload)
				? Payload[0]
				: undefined);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingControllerId:${Method}`,
	);
}

/** Extracts a required test-profile id. */
function ProfileIdOf(Payload: any, Method: string): string | number {

	const Raw =
		Payload?.profileId ??
		Payload?.profileID ??
		Payload?.profile ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	if (typeof Raw === "string" || (typeof Raw === "number" && Number.isFinite(Raw))) {
		return Raw;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingProfileId:${Method}`,
	);
}

/** Extracts a required test id. */
function TestIdOf(Payload: any, Method: string): string {

	const Raw =
		Payload?.testId ??
		Payload?.testID ??
		Payload?.extId ??
		Payload?.id ??
		(typeof Payload === "string"
			? Payload
			: Array.isArray(Payload)
				? Payload[0]
				: undefined);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingTestId:${Method}`,
	);
}

/** Extracts an optional test-expansion depth (`-1` means infinite). */
function LevelsOf(Payload: any): number {

	const Raw =
		Payload?.levels ??
		Payload?.level ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	return typeof Raw === "number" && Number.isFinite(Raw) ? Raw : -1;
}

/** Unwraps a one-element positional payload (`[value]` -> `value`). */
function UnwrapValue(Payload: any): any {

	return Array.isArray(Payload) && Payload.length === 1
		? Payload[0]
		: Payload;
}

/** Normalizes a URI value and rejects a non-URI value. */
function RequiredUriOf(Value: any, Method: string): any {

	const Uri = NormalizeUri(Value);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
}

/** Stable map key for one URI component record. */
function DocumentKeyOf(Uri: any): string {

	return JSON.stringify([
		Uri?.scheme ?? "",

		Uri?.authority ?? "",

		Uri?.path ?? "",

		Uri?.query ?? "",

		Uri?.fragment ?? "",
	]);
}

/** Extracts a document URI from Mountain's array, object or bare-URI payloads. */
function DocumentUriOf(Payload: any, Method: string): any {

	let Raw: any;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		Raw =
			First && typeof First === "object" && !Array.isArray(First)
				? (First.uri ??
					First.resource ??
					First.uriComponents ??
					First)
				: First;
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload.uri ??
			Payload.resource ??
			Payload.uriComponents ??
			Payload.document?.uri ??
			Payload;
	} else {
		Raw = Payload;
	}

	return RequiredUriOf(Raw, Method);
}

/** Extracts the URI and event body from a `$acceptModelChanged` payload. */
function ModelChangedOf(
	Payload: any,

	Method: string,
): { Uri: any; Event: any } {

	let UriRaw: any;

	let Event: any;

	if (Array.isArray(Payload)) {
		UriRaw = Payload[0];

		Event = Payload[1] ?? {};
	} else if (Payload && typeof Payload === "object") {
		UriRaw = Payload.uri ?? Payload.resource ?? Payload.uriComponents;

		Event = Payload.event ?? Payload;
	} else {
		UriRaw = Payload;

		Event = {};
	}

	return {
		Event:
			Event && typeof Event === "object" && !Array.isArray(Event)
				? Event
				: {},

		Uri: RequiredUriOf(UriRaw, Method),
	};
}

/** Normalizes one `$acceptModelAdded` payload into a vanilla `addedDocuments` entry. */
function AddedDocumentOf(Payload: any, Method: string): any {

	const Raw = Array.isArray(Payload) ? Payload[0] : Payload;

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDocument:${Method}`,
		);
	}

	const Uri = RequiredUriOf(
		Raw.uri ?? Raw.resource ?? Raw.uriComponents,

		Method,
	);

	const Lines = Array.isArray(Raw.lines)
		? Raw.lines.map((Each: any) => String(Each ?? ""))
		: typeof Raw.content === "string"
			? Raw.content.split(/\r\n|\r|\n/)
			: [];

	const Version =
		typeof Raw.versionId === "number"
			? Raw.versionId
			: typeof Raw.version === "number"
				? Raw.version
				: 1;

	return {
		EOL:
			typeof Raw.eol === "string"
				? Raw.eol
				: typeof Raw.EOL === "string"
					? Raw.EOL
					: "\n",

		encoding: typeof Raw.encoding === "string" ? Raw.encoding : "utf8",

		isDirty: Raw.isDirty === true,

		isReadonly: Raw.isReadonly === true,

		languageId:
			typeof Raw.languageId === "string"
				? Raw.languageId
				: typeof Raw.languageIdentifier === "string"
					? Raw.languageIdentifier
					: "plaintext",

		lines: Lines,

		uri: Uri,

		versionId: Version,
	};
}

/** Applies Mountain's 1-based delta changes to a mirrored line array. */
function ApplyDocumentChanges(
	Lines: string[],

	Changes: any[],

	Content: any,
): string[] {

	if (typeof Content === "string" && Changes.length === 0) {
		return Content.split(/\r\n|\r|\n/);
	}

	const Next = [...Lines];

	for (const Change of Changes) {
		const Range = Change?.range;

		if (!Range) continue;

		const StartLine = Number(Range.startLineNumber);

		const EndLine = Number(Range.endLineNumber);

		const StartColumn = Number(Range.startColumn);

		const EndColumn = Number(Range.endColumn);

		if (
			!Number.isFinite(StartLine) ||
			!Number.isFinite(EndLine) ||
			!Number.isFinite(StartColumn) ||
			!Number.isFinite(EndColumn) ||
			StartLine < 1 ||
			EndLine < 1 ||
			StartLine > Next.length ||
			EndLine > Next.length
		) {
			continue;
		}

		const Text = typeof Change.text === "string" ? Change.text : "";

		const StartText = Next[StartLine - 1] ?? "";

		const EndText = Next[EndLine - 1] ?? "";

		const Merged =
			StartText.slice(0, Math.max(0, StartColumn - 1)) +
			Text +
			EndText.slice(Math.max(0, EndColumn - 1));

		Next.splice(
			StartLine - 1,

			EndLine - StartLine + 1,

			...Merged.split(/\r\n|\r|\n/),
		);
	}

	return Next;
}

/** Extracts the `{ files }` list from a file-operation notification. */
function FileOperationFilesOf(Payload: any, Method: string): any[] {

	const Raw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.files ?? Payload);

	if (!Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingFiles:${Method}`,
		);
	}

	return Raw;
}

/** Builds vanilla `{ target }` entries for create/delete file operations. */
function FileTargetsOf(Payload: any, Method: string): any[] {

	return FileOperationFilesOf(Payload, Method).map((Each: any) => ({
		target: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.uri ?? Each.target ?? Each.resource ?? Each)
				: Each,

			Method,
		),
	}));
}

/** Builds vanilla `{ source, target }` entries for move/rename file operations. */
function RenamedFilesOf(Payload: any, Method: string): any[] {

	return FileOperationFilesOf(Payload, Method).map((Each: any) => ({
		source: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.oldUri ?? Each.source ?? Each.from)
				: undefined,

			Method,
		),

		target: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.newUri ?? Each.target ?? Each.to)
				: undefined,

			Method,
		),
	}));
}

/** Unwraps Mountain's `[record]` or bare record for terminal payloads. */
function TerminalRecordOf(Payload: any): any {

	if (Array.isArray(Payload) && Payload.length > 0) {
		return Payload[0];
	}

	return Payload;
}

/** Extracts a required terminal id from a terminal payload. */
function TerminalIdOf(Payload: any, Method: string): string | number {

	const Record = TerminalRecordOf(Payload);

	const Raw =
		typeof Record === "object" && Record !== null
			? (Record.id ?? Record.terminalId ?? Record.handle)
			: Record;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingTerminalId:${Method}`,
	);
}

/** Normalizes one debug-session DTO (`{ id, type, name, configuration }`). */
function DebugSessionDtoOf(Payload: any, Method: string): any {

	const Raw = UnwrapValue(Payload);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
		const Id = Raw.id ?? Raw.sessionId;

		if (typeof Id === "string" && Id.length > 0) {
			return { ...Raw, id: Id };
		}

		if (typeof Id === "number" && Number.isFinite(Id)) {
			return { ...Raw, id: String(Id) };
		}
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSessionId:${Method}`,
	);
}

/** Extracts a numeric debug provider/factory handle. */
function DebugHandleOf(Value: any, Method: string): number {

	const Handle =
		typeof Value === "number"
			? Value
			: typeof Value === "string" && /^\d+$/.test(Value)
				? Number(Value)
				: NaN;

	if (!Number.isFinite(Handle) || Handle < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
}

/** Extracts the item handle from a tree-child payload. */
function TreeItemHandleOf(Payload: any): string | undefined {

	const Raw = Array.isArray(Payload)
		? Payload[1]
		: (Payload?.treeItemHandle ?? Payload?.elementHandle);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	return undefined;
}

/** Converts one ext-host `TreeItem` DTO into Mountain's tree-item wire shape. */
function TreeItemOf(Item: any): any {

	if (!Item || typeof Item !== "object" || Array.isArray(Item)) {
		return undefined;
	}

	const RawLabel = Item.label;

	let Label = "";

	if (typeof RawLabel === "string") {
		Label = RawLabel;
	} else if (RawLabel && typeof RawLabel === "object") {
		Label =
			typeof RawLabel.label === "string"
				? RawLabel.label
				: typeof RawLabel.label?.value === "string"
					? RawLabel.label.value
					: typeof RawLabel.value === "string"
						? RawLabel.value
						: "";
	}

	let Icon = "";

	const RawIcon = Item.icon ?? Item.iconDark ?? Item.themeIcon;

	if (typeof RawIcon === "string") {
		Icon = RawIcon;
	} else if (RawIcon && typeof RawIcon === "object") {
		Icon =
			typeof RawIcon.id === "string"
				? RawIcon.id
				: typeof RawIcon.external === "string"
					? RawIcon.external
					: typeof RawIcon.path === "string"
						? RawIcon.path
						: "";
	}

	const CollapsibleState =
		typeof Item.collapsibleState === "number"
			? Item.collapsibleState
			: Item.isCollapsed === true
				? 1
				: 0;

	return {
		...Item,

		collapsibleState: CollapsibleState,

		handle:
			typeof Item.handle === "string"
				? Item.handle
				: String(Item.handle ?? ""),

		icon: Icon,

		isCollapsed: CollapsibleState === 1,

		label: Label,
	};
}

/** Extracts the children from an `ExtHostTreeViews.$getChildren` reply. */
function TreeChildrenOf(Result: any): any[] {

	if (!Array.isArray(Result) || Result.length === 0) return [];

	const First = Result[0];

	if (!Array.isArray(First) || First.length < 1) return [];

	return First.slice(1)
		.map(TreeItemOf)
		.filter((Each: any) => Each !== undefined);
}

/** Extracts a numeric file-system provider handle. */
function FsHandleOf(Payload: any, Method: string): number {

	const Raw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.handle ?? Payload?.providerHandle);

	const Handle =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Handle) || Handle < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
}

/** Extracts a URI field (`resource`, `uri`, `oldUri`, `newUri`) from a payload. */
function FsUriOf(
	Payload: any,

	Keys: string[],

	Method: string,
): any {

	const Record =
		Array.isArray(Payload) && Payload[0] && typeof Payload[0] === "object"
			? Payload[0]
			: Payload;

	let Raw: any;

	for (const Key of Keys) {
		if (Record && typeof Record === "object" && Record[Key] !== undefined) {
			Raw = Record[Key];

			break;
		}
	}

	return RequiredUriOf(Raw, Method);
}

/** Extracts a plain options object from a file-system request payload. */
function FsOptionsOf(Payload: any): any {

	const Record =
		Array.isArray(Payload) && Payload[0] && typeof Payload[0] === "object"
			? Payload[0]
			: Payload;

	const Raw =
		Record && typeof Record === "object"
			? (Record.options ?? Record.opts)
			: undefined;

	return Raw && typeof Raw === "object" && !Array.isArray(Raw)
		? { ...Raw }
		: {};
}

/** Decodes a base64 (or byte-array) content field into bytes. */
function DecodeBase64Bytes(Value: any, Method: string): Uint8Array {

	if (typeof Value === "string") {
		return new Uint8Array(Buffer.from(Value, "base64"));
	}

	if (Array.isArray(Value)) {
		return Uint8Array.from(Value.map((Each: any) => Number(Each) & 0xff));
	}

	if (Value && typeof Value === "object") {
		const Raw = Value.buffer ?? Value.data ?? Value.bytes;

		if (typeof Raw === "string") {
			return new Uint8Array(Buffer.from(Raw, "base64"));
		}

		if (Array.isArray(Raw)) {
			return Uint8Array.from(Raw.map((Each: any) => Number(Each) & 0xff));
		}

		if (Raw instanceof Uint8Array) {
			return Raw;
		}
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingContent:${Method}`,
	);
}

/** Encodes an ext-host `VSBuffer` / byte reply as `{ buffer: "<base64>" }`. */
function EncodeBufferReply(Result: any): { buffer: string } {

	let Bytes: Uint8Array | undefined;

	if (Result instanceof Uint8Array) {
		Bytes = Result;
	} else if (Result && typeof Result === "object") {
		const Raw = Result.buffer ?? Result.data;

		if (Raw instanceof Uint8Array) {
			Bytes = Raw;
		} else if (Array.isArray(Raw)) {
			Bytes = Uint8Array.from(Raw);
		} else if (typeof Raw === "string") {
			return { buffer: Raw };
		}
	} else if (typeof Result === "string") {
		return { buffer: Result };
	}

	return {
		buffer: Bytes
			? Buffer.from(Bytes).toString("base64")
			: "",
	};
}

/** Cached Rest `VSBuffer` class used by the ext-host `RPCProtocol`. */
let VSBufferClassPromise: Promise<any> | undefined;

/** Loads the Rest output's `VSBuffer` class (same module URL as the RPC). */
function LoadVSBufferClass(): Promise<any> {

	if (!VSBufferClassPromise) {
		VSBufferClassPromise = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				const Module = await import(
					pathToFileURL(
						path.join(Root, "vs/base/common/buffer.js"),
					).href
				);

				return Module?.VSBuffer;
			} catch {
				return undefined;
			}
		})();
	}

	return VSBufferClassPromise;
}

/** Wraps bytes in the ext-host `VSBuffer` class when it is loadable. */
async function WrapVSBuffer(Bytes: Uint8Array): Promise<any> {

	const Ctor = await LoadVSBufferClass();

	if (Ctor && typeof Ctor.wrap === "function") {
		return Ctor.wrap(Bytes);
	}

	return { buffer: Bytes, byteLength: Bytes.byteLength };
}

/** Reverse notification table keyed by Mountain method name. */
export const ReverseNotifications: Readonly<
	Record<string, ReverseRoute>
> = {

	"$deltaWorkSpaceFolders": {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const Workspace = WorkspaceDataOf(Payload, State);

			State.Workspace = Workspace;

			State.WorkspaceSeeded = true;

			const ExtHostWorkspace = ProxyOf(State, "ExtHostWorkspace");

			await ExtHostWorkspace.$acceptWorkspaceData(
				Workspace,

				WorkspaceMode,
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},

	"configuration.change": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataOf(Payload);

			if (!Data) {
				// Legacy keys-only sender: the provider write already sent
				// the full `configuration.changed`, so acknowledge without a
				// second accept/event.
				return undefined;
			}

			State.Configuration = Data;

			const Configuration = ProxyOf(State, "ExtHostConfiguration");

			await Configuration.$acceptConfigurationChanged(
				Data,

				ConfigurationChangeOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"configuration.changed": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:configuration.changed",
				);
			}

			State.Configuration = Data;

			const Configuration = ProxyOf(State, "ExtHostConfiguration");

			await Configuration.$acceptConfigurationChanged(
				Data,

				ConfigurationChangeOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"progress.cancel": CallRoute(
		"Notification",

		"ExtHostProgress",

		"$acceptProgressCanceled",

		(Payload: any) => [ProgressHandleOf(Payload, "progress.cancel")],
	),

	"webview.dispose": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)

				? "$disposeWebviewView"
				: "$onDidDisposeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.dispose";

			const Handle = HandleOf(Payload, Method);

			const Key = String(Handle);

			if (HasViewId(Payload)) {
				if (!State.ResolvedViews.has(Key)) {
					State.PendingDispose.add(Key);

					State.PendingVisibility.delete(Key);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$disposeWebviewView(Handle);

				State.ResolvedViews.delete(Key);

				State.PendingVisibility.delete(Key);

				State.PendingDispose.delete(Key);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidDisposeWebviewPanel(Handle);

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},

	"webview.message": CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMessage",

		(Payload: any) => [
			HandleOf(Payload, "webview.message"),

			SerializeMessage(Payload?.message),

			{ value: [] },
		],
	),

	"webview.viewState": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)

				? "$onDidChangeWebviewViewVisibility"
				: "$onDidChangeWebviewPanelViewStates",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.viewState");

			const Visible = Boolean(Payload?.visible);

			if (HasViewId(Payload)) {
				const Key = String(Handle);

				if (!State.ResolvedViews.has(Key)) {
					State.PendingVisibility.set(Key, Visible);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$onDidChangeWebviewViewVisibility(Handle, Visible);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidChangeWebviewPanelViewStates({
				[String(Handle)]: {
					active: Boolean(Payload?.active),

					position: PanelPosition(Payload),

					visible: Visible,
				},
			});

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},

	"tree.releaseDragOperation": CallRoute(
		"Notification",

		"ExtHostTreeViews",

		"$releaseDragOperation",

		(Payload: any) => [
			OperationUuidOf(Payload, "tree.releaseDragOperation"),
		],
	),

	"ExtHostCustomEditors$resolveCustomEditor": {
		Kind: "Notification",

		Proxy: "$resolveCustomEditor",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, Resource, ViewType } =
				CustomEditorResolveOf(
					Payload,

					"ExtHostCustomEditors$resolveCustomEditor",
				);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$resolveCustomEditor(
				Resource,

				Handle,

				ViewType,

				InitData,

				Position,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	},

	"quickInput.onDidAccept": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidAccept",

		(Payload: any) => [SessionIdOf(Payload, "quickInput.onDidAccept")],
	),

	"quickInput.onDidChangeValue": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeValue",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidChangeValue"),

			QuickInputValueOf(Payload),
		],
	),

	"quickInput.onDidHide": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidHide",

		(Payload: any) => [SessionIdOf(Payload, "quickInput.onDidHide")],
	),

	"quickInput.onDidTriggerButton": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerButton",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputCheckedOf(Payload),
		],
	),

	"quickInput.onDidChangeActive": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeActive",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidChangeActive"),

			QuickInputHandlesOf(Payload),
		],
	),

	"quickInput.onDidChangeSelection": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeSelection",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidChangeSelection"),

			QuickInputHandlesOf(Payload),
		],
	),

	"quickInput.onDidTriggerItemButton": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerItemButton",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputItemHandleOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputCheckedOf(Payload),
		],
	),

	"quickInput.onItemSelected": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onItemSelected",

		(Payload: any) => [QuickInputHandleOf(Payload, "quickInput.onItemSelected")],
	),

	// =====================================================================
	// Mountain model / file / document / terminal / task / debug / auth
	// reverse notifications (non-language-feature families).
	// =====================================================================

	"$acceptModelAdded": {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Document = AddedDocumentOf(
				Payload,

				"$acceptModelAdded",
			);

			State.Documents.set(DocumentKeyOf(Document.uri), [
				...Document.lines,
			]);

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				addedDocuments: [Document],
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	"$acceptModelChanged": {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptModelChanged";

			const { Event, Uri } = ModelChangedOf(Payload, Method);

			const Key = DocumentKeyOf(Uri);

			const Previous = State.Documents.get(Key) ?? [];

			let Changes: any[] = Array.isArray(Event.changes)
				? Event.changes
				: [];

			if (typeof Event.content === "string" && Changes.length === 0) {
				const LastLine =
					Previous.length > 0
						? (Previous[Previous.length - 1] ?? "")
						: "";

				Changes = [
					{
						range: {
							endColumn: LastLine.length + 1,

							endLineNumber: Math.max(1, Previous.length),

							startColumn: 1,

							startLineNumber: 1,
						},

						rangeLength: 0,

						rangeOffset: 0,

						text: Event.content,
					},
				];
			}

			const Events = { ...Event, changes: Changes };

			const IsDirty =
				typeof Event.isDirty === "boolean"
					? Event.isDirty
					: typeof Payload?.isDirty === "boolean"
						? Payload.isDirty
						: false;

			State.Documents.set(
				Key,

				ApplyDocumentChanges(Previous, Changes, Event.content),
			);

			const Documents = ProxyOf(State, "ExtHostDocuments");

			await Documents.$acceptModelChanged(Uri, Events, IsDirty);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	},

	"$acceptModelSaved": {
		Kind: "Notification",

		Proxy: "$acceptModelSaved",

		Run: async (Payload: any, State: ReverseState) => {
			const Uri = DocumentUriOf(Payload, "$acceptModelSaved");

			const Documents = ProxyOf(State, "ExtHostDocuments");

			await Documents.$acceptModelSaved(Uri);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	},

	"$acceptModelRemoved": {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Uri = DocumentUriOf(Payload, "$acceptModelRemoved");

			State.Documents.delete(DocumentKeyOf(Uri));

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				removedDocuments: [Uri],
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	"document.willSave": {
		Kind: "Notification",

		Proxy: "$participateInSave",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "document.willSave";

			const Uri = DocumentUriOf(Payload, Method);

			const Reason =
				typeof Payload?.reason === "number" &&
				Number.isFinite(Payload.reason)
					? Payload.reason
					: 1;

			const SaveParticipant = ProxyOf(
				State,

				"ExtHostDocumentSaveParticipant",
			);

			await SaveParticipant.$participateInSave(Uri, Reason);

			return undefined;
		},

		Shape: "ExtHostDocumentSaveParticipant",
	},

	"$acceptDidCreateFiles": {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidCreateFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.CREATE = 0.
			await Events.$onDidRunFileOperation(0, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	"$acceptDidDeleteFiles": {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidDeleteFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.DELETE = 1.
			await Events.$onDidRunFileOperation(1, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	"$acceptDidRenameFiles": {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = RenamedFilesOf(
				Payload,

				"$acceptDidRenameFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.MOVE = 2.
			await Events.$onDidRunFileOperation(2, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	"$onDidReceiveMessage": {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$onDidReceiveMessage";

			const RawHandle = Array.isArray(Payload)
				? Payload[0]
				: Payload?.handle;

			const Handle = HandleOf({ handle: RawHandle }, Method);

			const Message = Array.isArray(Payload)
				? Payload[1]
				: Payload?.message;

			const Webviews = ProxyOf(State, "ExtHostWebviews");

			await Webviews.$onMessage(
				Handle,

				SerializeMessage(Message),

				{ value: [] },
			);

			return undefined;
		},

		Shape: "ExtHostWebviews",
	},

	"$acceptActiveColorTheme": {
		Kind: "Notification",

		Proxy: "$onColorThemeChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Kind =
				typeof Payload?.kind === "number" ? Payload.kind : 0;

			const Type =
				Kind === 1
					? "light"
					: Kind === 3
						? "hcDark"
						: Kind === 4
							? "hcLight"
							: "dark";

			const Theming = ProxyOf(State, "ExtHostTheming");

			await Theming.$onColorThemeChange(Type);

			return undefined;
		},

		Shape: "ExtHostTheming",
	},

	"$acceptTerminalProcessData": {
		Kind: "Notification",

		Proxy: "$acceptTerminalProcessData",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalProcessData";

			const Id = TerminalIdOf(Payload, Method);

			const Data = Array.isArray(Payload)
				? Payload[1]
				: Payload?.data;

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalProcessData(
				Id,

				typeof Data === "string" ? Data : String(Data ?? ""),
			);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalProcessExit": {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalProcessExit",
			);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalClosed(
				Id,

				undefined,

				undefined,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalClosed": {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(Payload, "$acceptTerminalClosed");

			const ExitCode =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitCode === "number"
					? Record.exitCode
					: undefined;

			const ExitReason =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitReason === "number"
					? Record.exitReason
					: undefined;

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalClosed(Id, ExitCode, ExitReason);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalOpened": {
		Kind: "Notification",

		Proxy: "$acceptTerminalOpened",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalOpened";

			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(Payload, Method);

			const Name =
				typeof Record?.name === "string"
					? Record.name
					: typeof Record?.title === "string"
						? Record.title
						: "";

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalOpened(Id, undefined, Name, {
				name: Name,
			});

			const Pid = Record?.pid ?? Record?.processId;

			if (
				(typeof Pid === "number" && Number.isFinite(Pid)) ||
				(typeof Pid === "string" && Pid.length > 0)
			) {
				await Terminal.$acceptTerminalProcessId(Id, Pid);
			}

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptActiveTerminalChanged": {
		Kind: "Notification",

		Proxy: "$acceptActiveTerminalChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Raw =
				typeof Record === "object" && Record !== null
					? (Record.id ?? Record.terminalId ?? null)
					: Record;

			const Id =
				Raw === null || Raw === undefined
					? null
					: TerminalIdOf(Payload, "$acceptActiveTerminalChanged");

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptActiveTerminalChanged(Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalStateChanged": {
		Kind: "Notification",

		Proxy: "$acceptTerminalInteraction",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			if (
				Record &&
				typeof Record === "object" &&
				Record.interactedWith === false
			) {
				// The vanilla ext host can only flip `isInteractedWith` to
				// true; there is no event for clearing it.
				return undefined;
			}

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalStateChanged",
			);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalInteraction(Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalShellIntegrationActivated": {
		Kind: "Notification",

		Proxy: "$shellIntegrationChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellIntegrationActivated",
			);

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellIntegrationChange(Id, false);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	"$acceptTerminalCwdChange": {
		Kind: "Notification",

		Proxy: "$cwdChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalCwdChange",
			);

			const Cwd = typeof Record?.cwd === "string" ? Record.cwd : "";

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$cwdChange(Id, Cwd);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	"$acceptTerminalShellExecutionStart": {
		Kind: "Notification",

		Proxy: "$shellExecutionStart",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellExecutionStart",
			);

			const CommandLine =
				typeof Record?.commandLine === "string"
					? Record.commandLine
					: typeof Record?.command === "string"
						? Record.command
						: "";

			const Confidence =
				typeof Record?.confidence === "number" &&
				Number.isFinite(Record.confidence)
					? Record.confidence
					: 0;

			const IsTrusted = Record?.isTrusted === true;

			const Cwd =
				typeof Record?.cwd === "string" ? Record.cwd : undefined;

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellExecutionStart(
				Id,

				false,

				CommandLine,

				Confidence,

				IsTrusted,

				Cwd,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	"$acceptTerminalShellExecutionEnd": {
		Kind: "Notification",

		Proxy: "$shellExecutionEnd",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellExecutionEnd",
			);

			const CommandLine =
				typeof Record?.commandLine === "string"
					? Record.commandLine
					: typeof Record?.command === "string"
						? Record.command
						: "";

			const Confidence =
				typeof Record?.confidence === "number" &&
				Number.isFinite(Record.confidence)
					? Record.confidence
					: 0;

			const IsTrusted = Record?.isTrusted === true;

			const ExitCode =
				typeof Record?.exitCode === "number" &&
				Number.isFinite(Record.exitCode)
					? Record.exitCode
					: undefined;

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellExecutionEnd(
				Id,

				CommandLine,

				Confidence,

				IsTrusted,

				ExitCode,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	"$acceptExecutedTerminalCommand": {
		Kind: "Notification",

		Proxy: "$acceptDidExecuteCommand",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptExecutedTerminalCommand",
			);

			const Command: any = {
				commandLine:
					typeof Record?.commandLine === "string"
						? Record.commandLine
						: typeof Record?.command === "string"
							? Record.command
							: "",

				cwd:
					typeof Record?.cwd === "string"
						? Record.cwd
						: undefined,

				exitCode:
					typeof Record?.exitCode === "number" &&
					Number.isFinite(Record.exitCode)
						? Record.exitCode
						: undefined,

				output:
					typeof Record?.output === "string"
						? Record.output
						: undefined,
			};

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptDidExecuteCommand(Id, Command);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"ExtHostTaskService$onDidStartTask": {
		Kind: "Notification",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTask(
				Args[0],

				Args[1] ?? 0,

				Args[2] ?? Args[0]?.task?.definition ?? {},

				Args[3],
			);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	"ExtHostTaskService$onDidStartTaskProcess": {
		Kind: "Notification",

		Proxy: "$onDidStartTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	"ExtHostTaskService$onDidEndTaskProcess": {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	"ExtHostTaskService$onDidEndTask": {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$OnDidEndTask(Args[0], Args[1]);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	"$onDidChangeAuthenticationSessions": {
		Kind: "Notification",

		Proxy: "$onDidChangeAuthenticationSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Record =
				Payload && typeof Payload === "object" ? Payload : {};

			const RawId =
				Record.providerId ?? Record.id ?? Record.provider?.id;

			if (typeof RawId !== "string" || RawId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingProviderId:$onDidChangeAuthenticationSessions",
				);
			}

			const Label =
				typeof Record.label === "string"
					? Record.label
					: typeof Record.provider?.label === "string"
						? Record.provider.label
						: RawId;

			const Filter = Array.isArray(Record.extensionIdFilter)
				? Record.extensionIdFilter.map((Each: any) =>
						String(Each),
					)
				: undefined;

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			await Authentication.$onDidChangeAuthenticationSessions(
				RawId,

				Label,

				Filter,
			);

			return undefined;
		},

		Shape: "ExtHostAuthentication",
	},

	"ExtHostDebug$onDidStartDebugSession": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebug$onDidStartDebugSession",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionStarted(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$onDidTerminateDebugSession": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebug$onDidTerminateDebugSession",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionTerminated(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"$treeView:selectionChanged": {
		Kind: "Notification",

		Proxy: "$setSelectionAndFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:selectionChanged";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const Handles =
				StringListOf(Payload?.selectedHandles ?? Payload?.selection) ??
				[];

			const FocusRaw = Payload?.focus ?? Payload?.focusedHandle;

			const FocusedHandle =
				typeof FocusRaw === "string" && FocusRaw.length > 0
					? FocusRaw
					: typeof FocusRaw === "number" && Number.isFinite(FocusRaw)
						? String(FocusRaw)
						: undefined;

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setSelectionAndFocus(
				ViewId,

				Handles,

				FocusedHandle,
			);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:collapseElement": {
		Kind: "Notification",

		Proxy: "$setExpanded",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:collapseElement";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const HandleRaw = Payload?.elementHandle ?? Payload?.handle;

			if (typeof HandleRaw !== "string" || HandleRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setExpanded(ViewId, HandleRaw, false);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:expandElement": {
		Kind: "Notification",

		Proxy: "$setExpanded",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:expandElement";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const HandleRaw = Payload?.elementHandle ?? Payload?.handle;

			if (typeof HandleRaw !== "string" || HandleRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setExpanded(ViewId, HandleRaw, true);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:visibilityChanged": {
		Kind: "Notification",

		Proxy: "$setVisible",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewId = TreeViewIdOf(
				Payload,

				"$treeView:visibilityChanged",

				"viewId",
			);

			const Visible = Payload?.visible === true;

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setVisible(ViewId, Visible);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},
};

/** Extracts Mountain's positional language-feature argument array. */
function LanguageArgumentsOf(Payload: any, Method: string): any[] {

	if (Array.isArray(Payload)) return Payload;

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) return Payload.arguments;

		if (Array.isArray(Payload.args)) return Payload.args;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidArguments:${Method}`,
	);
}

/** Reads `[handle, resource]` from Mountain's language-feature arguments. */
function LanguagePair(Args: any[], Method: string): [any, any] {

	return [
		HandleOf({ handle: Args[0] }, Method),

		UriOf({ uri: Args[1] }, Method),
	];
}

/** Rewrites Mountain's position spellings to vanilla `IPosition` keys. */
function LanguagePositionOf(Value: any): any {

	if (!Value || typeof Value !== "object") return Value;

	if (
		typeof Value.lineNumber === "number" ||
		typeof Value.column === "number"
	) {
		return Value;
	}

	if (typeof Value.line === "number" || typeof Value.character === "number") {
		return {
			column: typeof Value.character === "number" ? Value.character : 0,

			lineNumber: typeof Value.line === "number" ? Value.line : 0,
		};
	}

	if (typeof Value.Line === "number" || typeof Value.Character === "number") {
		return {
			column: typeof Value.Character === "number" ? Value.Character : 0,

			lineNumber: typeof Value.Line === "number" ? Value.Line : 0,
		};
	}

	return Value;
}

/** Coerces a missing context argument to an empty object. */
function LanguageContextOf(Value: any): any {

	return Value && typeof Value === "object" && !Array.isArray(Value)
		? Value
		: {};
}

/** Reads `[handle, sessionId, itemId]` from a hierarchy request. */
function HierarchyArgsOf(
	Args: any[],
	Method: string,
): [any, string, string] {

	const Handle = HandleOf({ handle: Args[0] }, Method);

	let SessionId = Args[1];

	let ItemId = Args[2];

	if (SessionId && typeof SessionId === "object") {
		const Item = SessionId;

		SessionId =
			Item._sessionId ?? Item.sessionId ?? Item.SessionId ?? undefined;

		ItemId = Item._itemId ?? Item.itemId ?? Item.ItemId ?? undefined;
	}

	if (typeof SessionId !== "string" || typeof ItemId !== "string") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHierarchyItem:${Method}`,
		);
	}

	return [Handle, SessionId, ItemId];
}

/** Reads the raw bytes of a semantic-token reply (`VSBuffer`, view or array). */
function SemanticTokenBytes(Value: any): Uint8Array | undefined {

	if (!Value) return undefined;

	if (Value instanceof Uint8Array) return Value;

	if (ArrayBuffer.isView(Value)) {
		return new Uint8Array(
			Value.buffer,

			Value.byteOffset,

			Value.byteLength,
		);
	}

	if (Value instanceof ArrayBuffer) return new Uint8Array(Value);

	if (typeof Value === "object" && Value.buffer !== undefined) {
		return SemanticTokenBytes(Value.buffer);
	}

	return undefined;
}

/** Decodes the vanilla little-endian `encodeSemanticTokensDto` payload. */
function DecodeSemanticTokens(Value: any): any {

	const Bytes = SemanticTokenBytes(Value);

	if (!Bytes) return Value ?? null;

	if (Bytes.byteLength < 8) return null;

	try {
		const View = new DataView(
			Bytes.buffer,

			Bytes.byteOffset,

			Bytes.byteLength,
		);

		let Offset = 0;

		const Read = (): number => {
			const Word = View.getUint32(Offset, true);

			Offset += 4;

			return Word;
		};

		const Id = Read();

		const Kind = Read();

		if (Kind === 1) {
			const Length = Read();

			const Data: number[] = [];

			for (let Index = 0; Index < Length; Index++) Data.push(Read());

			return { data: Data, id: Id, type: "full" };
		}

		if (Kind === 2) {
			const Count = Read();

			const Deltas: any[] = [];

			for (let Index = 0; Index < Count; Index++) {
				const Start = Read();

				const DeleteCount = Read();

				const Length = Read();

				const Data: number[] = [];

				for (let Item = 0; Item < Length; Item++) Data.push(Read());

				Deltas.push({
					data: Length > 0 ? Data : undefined,

					deleteCount: DeleteCount,

					start: Start,
				});
			}

			return { deltas: Deltas, id: Id, type: "delta" };
		}

		return null;
	} catch {
		return null;
	}
}

/** Unwraps the single `DecorationReply` tuple into a `FileDecoration` shape. */
function DecorationResultOf(Result: any): any {

	if (!Result || typeof Result !== "object") return undefined;

	const Entry = Result["0"] ?? Result[0];

	if (!Array.isArray(Entry)) return undefined;

	return {
		badge: Entry[2],

		color: Entry[3],

		propagate: Entry[0],

		tooltip: Entry[1],
	};
}

/** One language-feature reverse route: proxy method, shape and argument builder. */
interface LanguageFeatureRoute {

	readonly Shape?: string;

	readonly Proxy: string;

	readonly Build: (Args: any[], Method: string) => unknown[];

	readonly Finish?: (Result: any) => any;
}

/**
 * Language-feature reverse table keyed by the Mountain method name. Every
 * builder receives Mountain's `[handle, ...]` array and returns the exact
 * `ExtHostLanguageFeatures` argument list, including the trailing
 * `CancellationTokenStub`.
 */
const LanguageFeatureRoutes: Readonly<
	Record<string, LanguageFeatureRoute>
> = {

	"$prepareCallHierarchyItems": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareCallHierarchy",
	},

	"$prepareTypeHierarchyItems": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareTypeHierarchy",
	},

	"$provideCallHierarchyIncomingCalls": {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideCallHierarchyIncomingCalls",
	},

	"$provideCallHierarchyOutgoingCalls": {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideCallHierarchyOutgoingCalls",
	},

	"$provideCodeActions": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideCodeActions",
	},

	"$provideCodeLenses": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideCodeLenses",
	},

	"$provideCompletionItems": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideCompletionItems",
	},

	"$provideDeclaration": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDeclaration",
	},

	"$provideDefinition": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDefinition",
	},

	"$provideDocumentColors": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentColors",
	},

	"$provideDocumentFormattingEdits": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguageContextOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentFormattingEdits",
	},

	"$provideDocumentHighlights": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentHighlights",
	},

	"$provideDocumentLinks": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentLinks",
	},

	"$provideDocumentOnDropEdits": {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			if (typeof Args[1] === "number") {
				return [
					Handle,

					Args[1],

					UriOf({ uri: Args[2] }, Method),

					LanguagePositionOf(Args[3]),

					Args[4] ?? { items: [] },

					CancellationTokenStub,
				];
			}

			return [
				Handle,

				0,

				UriOf({ uri: Args[1] }, Method),

				LanguagePositionOf(Args[2]),

				Args[3] ?? { items: [] },

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentOnDropEdits",
	},

	"$provideDocumentRangeFormattingEdits": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentRangeFormattingEdits",
	},

	"$provideDocumentRangeSemanticTokens": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, Args[2], CancellationTokenStub];
		},

		Finish: DecodeSemanticTokens,

		Proxy: "$provideDocumentRangeSemanticTokens",
	},

	"$provideDocumentSemanticTokens": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, 0, CancellationTokenStub];
		},

		Finish: DecodeSemanticTokens,

		Proxy: "$provideDocumentSemanticTokens",
	},

	"$provideDocumentSymbols": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentSymbols",
	},

	"$provideEvaluatableExpression": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideEvaluatableExpression",
	},

	"$provideFileDecoration": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				[{ id: "0", uri: Resource }],

				CancellationTokenStub,
			];
		},

		Finish: DecorationResultOf,

		Proxy: "$provideDecorations",

		Shape: "ExtHostDecorations",
	},

	"$provideFoldingRanges": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, {}, CancellationTokenStub];
		},

		Proxy: "$provideFoldingRanges",
	},

	"$provideHover": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				undefined,

				CancellationTokenStub,
			];
		},

		Proxy: "$provideHover",
	},

	"$provideImplementation": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideImplementation",
	},

	"$provideInlayHints": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, Args[2], CancellationTokenStub];
		},

		Proxy: "$provideInlayHints",
	},

	"$provideInlineCompletions": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideInlineCompletions",
	},

	"$provideInlineValues": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideInlineValues",
	},

	"$provideLinkedEditingRanges": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideLinkedEditingRanges",
	},

	"$provideMultiDocumentHighlights": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			const OtherModels = Array.isArray(Args[3])
				? Args[3].map((Each: any) => NormalizeUri(Each))
				: [];

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				OtherModels,

				CancellationTokenStub,
			];
		},

		Proxy: "$provideMultiDocumentHighlights",
	},

	"$provideNewSymbolNames": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				Args[3],

				CancellationTokenStub,
			];
		},

		Proxy: "$provideNewSymbolNames",
	},

	"$provideOnTypeFormattingEdits": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				typeof Args[3] === "string" ? Args[3] : "",

				LanguageContextOf(Args[4]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideOnTypeFormattingEdits",
	},

	"$providePasteEdits": {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			if (typeof Args[1] === "number") {
				return [
					Handle,

					Args[1],

					UriOf({ uri: Args[2] }, Method),

					Array.isArray(Args[3]) ? Args[3] : [],

					Args[4] ?? { items: [] },

					LanguageContextOf(Args[5]),

					CancellationTokenStub,
				];
			}

			return [
				Handle,

				0,

				UriOf({ uri: Args[1] }, Method),

				Array.isArray(Args[2]) ? Args[2] : [],

				Args[3] ?? { items: [] },

				LanguageContextOf(Args[4]),

				CancellationTokenStub,
			];
		},

		Proxy: "$providePasteEdits",
	},

	"$provideReferences": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideReferences",
	},

	"$provideRenameEdits": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				typeof Args[3] === "string" ? Args[3] : "",

				CancellationTokenStub,
			];
		},

		Proxy: "$provideRenameEdits",
	},

	"$provideSelectionRanges": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				CancellationTokenStub,
			];
		},

		Proxy: "$provideSelectionRanges",
	},

	"$provideSignatureHelp": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideSignatureHelp",
	},

	"$provideStructuralDiff": {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Context = LanguageContextOf(Args[5]);

			return [
				Handle,

				UriOf({ uri: Args[1] }, Method),

				Args[2],

				UriOf({ uri: Args[3] }, Method),

				Args[4],

				{
					changes: Array.isArray(Context.changes)
						? Context.changes
						: [],
				},

				CancellationTokenStub,
			];
		},

		Proxy: "$provideStructuralDiff",
	},

	"$provideTypeDefinition": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideTypeDefinition",
	},

	"$provideTypeHierarchySubtypes": {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideTypeHierarchySubtypes",
	},

	"$provideTypeHierarchySupertypes": {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideTypeHierarchySupertypes",
	},

	"$provideWorkspaceSymbols": {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Search =
				typeof Args[1] === "string"
					? Args[1]
					: typeof Args[1]?.query === "string"
						? Args[1].query
						: "";

			return [Handle, Search, CancellationTokenStub];
		},

		Proxy: "$provideWorkspaceSymbols",
	},

	"$resolveRenameLocation": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$resolveRenameLocation",
	},
};

/** Expands `LanguageFeatureRoutes` into reverse request routes. */
function LanguageFeatureRequests(): Record<string, ReverseRoute> {

	const Out: Record<string, ReverseRoute> = {};

	for (const [Method, Spec] of Object.entries(LanguageFeatureRoutes)) {
		const Shape = Spec.Shape ?? "ExtHostLanguageFeatures";

		Out[Method] = {
			Kind: "Request",

			Proxy: Spec.Proxy,

			Run: async (Payload: any, State: ReverseState) => {
				const Args = LanguageArgumentsOf(Payload, Method);

				const Target = ProxyOf(State, Shape);

				const Result = await Target[Spec.Proxy](
					...Spec.Build(Args, Method),
				);

				return Spec.Finish ? Spec.Finish(Result) : Result;
			},

			Shape,
		};
	}

	return Out;
}

/** Reverse request table keyed by Mountain method name. */
export const ReverseRequests: Readonly<Record<string, ReverseRoute>> = {

	"$activateByEvent": {
		Kind: "Request",

		Proxy: "$activateByEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Event = ActivationEventOf(Payload);

			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$activateByEvent(
				Event,

				ActivationKindOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	"$deltaExtensions": {
		Kind: "Request",

		Proxy: "$deltaExtensions",

		Run: async (Payload: any, State: ReverseState) => {
			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$deltaExtensions(
				ExtensionDeltaOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	"webview.resolveView": {
		Kind: "Request",

		Proxy: "$resolveWebviewView",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.resolveView";

			const Handle = HandleOf(Payload, Method);

			const ViewId = ViewIdOf(Payload, Method);

			const Title =
				typeof Payload?.title === "string" ? Payload.title : "";

			const StateValue = Payload?.state;

			const Views = ProxyOf(State, "ExtHostWebviewViews");

			await Views.$resolveWebviewView(
				Handle,

				ViewId,

				Title,

				StateValue,

				CancellationTokenStub,
			);

			const Key = String(Handle);

			State.ResolvedViews.add(Key);

			if (State.PendingDispose.delete(Key)) {
				State.PendingVisibility.delete(Key);

				await Views.$disposeWebviewView(Handle);

				State.ResolvedViews.delete(Key);

				return undefined;
			}

			const PendingVisible = State.PendingVisibility.get(Key);

			if (PendingVisible !== undefined) {
				State.PendingVisibility.delete(Key);

				await Views.$onDidChangeWebviewViewVisibility(
					Handle,

					PendingVisible,
				);
			}

			return undefined;
		},

		Shape: "ExtHostWebviewViews",
	},

	"tree.handleDrag": {
		Kind: "Request",

		Proxy: "$handleDrag",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrag";

			const SourceViewId = TreeViewIdOf(Payload, Method, "sourceViewId");

			const Handles = StringListOf(Payload?.sourceTreeItemHandles) ?? [];

			const OperationUuid = OperationUuidOf(Payload, Method);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$handleDrag(
				SourceViewId,

				Handles,

				OperationUuid,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTreeViews",
	},

	"tree.handleDrop": {
		Kind: "Request",

		Proxy: "$handleDrop",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrop";

			const DestinationViewId = TreeViewIdOf(
				Payload,
				Method,
				"destinationViewId",
			);

			const RawRequestId = Payload?.requestId ?? Payload?.requestID;

			const RequestId = Number(RawRequestId ?? 0);

			if (!Number.isFinite(RequestId)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:InvalidRequestId:${Method}`,
				);
			}

			const TransferRaw =
				Payload?.treeDataTransfer ??
				Payload?.treeDataTransferDTO ??
				Payload?.dataTransfer;

			const TreeDataTransfer =
				TransferRaw &&
				typeof TransferRaw === "object" &&
				!Array.isArray(TransferRaw)
					? TransferRaw
					: { items: [] };

			const TargetHandle =
				Payload?.targetHandle ?? Payload?.targetItemHandle ?? undefined;

			const OperationUuid =
				typeof Payload?.operationUuid === "string" &&
				Payload.operationUuid.length > 0
					? Payload.operationUuid
					: undefined;

			const SourceViewIdRaw = Payload?.sourceViewId;

			const SourceViewId =
				(typeof SourceViewIdRaw === "string" ||
					typeof SourceViewIdRaw === "number") &&
				String(SourceViewIdRaw).length > 0
					? String(SourceViewIdRaw)
					: undefined;

			const SourceTreeItemHandles = StringListOf(
				Payload?.sourceTreeItemHandles,
			);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$handleDrop(
				DestinationViewId,

				RequestId,

				TreeDataTransfer,

				TargetHandle,

				CancellationTokenStub,

				OperationUuid,

				SourceViewId,

				SourceTreeItemHandles,
			);
		},

		Shape: "ExtHostTreeViews",
	},

	"scm.provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"scm.provideHistoryItems": {
		Kind: "Request",

		Proxy: "$provideHistoryItems",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideHistoryItems";

			const Handle = ScmHandleOf(Payload, Method);

			const Options = Payload?.options ?? Payload?.optionsDto ?? {};

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideHistoryItems(
				Handle,

				Options,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"scm.provideArtifactGroups": {
		Kind: "Request",

		Proxy: "$provideArtifactGroups",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideArtifactGroups";

			const Handle = ScmHandleOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideArtifactGroups(Handle, CancellationTokenStub);
		},

		Shape: "ExtHostSCM",
	},

	"scm.provideArtifacts": {
		Kind: "Request",

		Proxy: "$provideArtifacts",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideArtifacts";

			const Handle = ScmHandleOf(Payload, Method);

			const Group =
				Payload?.group ?? Payload?.groupId ?? Payload?.groupHandle ?? "";

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideArtifacts(
				Handle,

				Group,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"scm.validateInput": {
		Kind: "Request",

		Proxy: "$validateInput",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.validateInput";

			const Handle = ScmHandleOf(Payload, Method);

			const Value = typeof Payload?.value === "string" ? Payload.value : "";

			const CursorPosition =
				typeof Payload?.cursorPosition === "number" &&
				Number.isFinite(Payload.cursorPosition)
					? Payload.cursorPosition
					: typeof Payload?.position === "number" &&
						  Number.isFinite(Payload.position)
						? Payload.position
						: 0;

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$validateInput(Handle, Value, CursorPosition);
		},

		Shape: "ExtHostSCM",
	},

	"webview.deserialize": {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.deserialize";

			const Handle = HandleOf(Payload, Method);

			const ViewTypeRaw = Payload?.viewType ?? Payload?.viewId;

			if (
				typeof ViewTypeRaw !== "string" ||
				ViewTypeRaw.length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewType:${Method}`,
				);
			}

			const InitData = WebviewInitDataOf(
				Payload?.initData ?? Payload?.data,
			);

			const Position =
				typeof Payload?.position === "number" &&
				Number.isFinite(Payload.position) &&
				Payload.position >= 0
					? Payload.position
					: 0;

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$deserializeWebviewPanel(
				Handle,

				ViewTypeRaw,

				InitData,

				Position,
			);

			return undefined;
		},

		Shape: "ExtHostWebviewPanels",
	},

	"ExtHostCustomEditors$onSaveCustomDocument": {
		Kind: "Request",

		Proxy: "$onSave",

		Run: async (Payload: any, State: ReverseState) => {
			const { Resource, ViewType } = CustomEditorDocumentOf(
				Payload,

				"ExtHostCustomEditors$onSaveCustomDocument",
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$onSave(
				Resource,

				ViewType,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	},

	"debug.focusStackFrame": {
		Kind: "Request",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDtoOf(Payload, "debug.focusStackFrame");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptStackFrameFocus(Focus);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"decorations.provide": {
		Kind: "Request",

		Proxy: "$provideDecorations",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handles, Requests } = DecorationRequestsOf(Payload);

			if (Requests.length === 0) return {};

			const Decorations = ProxyOf(State, "ExtHostDecorations");

			let Candidates =
				Handles.length > 0
					? Handles
					: DecorationProviderEntries().map((Entry) => Entry.Handle);

			if (Candidates.length === 0) {
				Candidates = Array.from(
					{ length: 16 },
					(_Value, Index) => Index,
				);
			}

			const Merged: Record<string, unknown> = {};

			await Promise.all(
				Candidates.map(async (Handle) => {
					try {
						const Part = await Decorations.$provideDecorations(
							Handle,

							Requests,

							CancellationTokenStub,
						);

						if (Part && typeof Part === "object") {
							Object.assign(Merged, Part);
						}
					} catch {
						/* skip a provider that unregistered or failed */
					}
				}),
			);

			return Merged;
		},

		Shape: "ExtHostDecorations",
	},

	"uri.handle": {
		Kind: "Request",

		Proxy: "$handleExternalUri",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "uri.handle";

			const RawUri =
				typeof Payload === "string"
					? Payload
					: (Payload?.uri ??
						Payload?.uriComponents ??
						Payload?.resource);

			const Uri = NormalizeUri(RawUri);

			if (
				!Uri ||
				typeof Uri !== "object" ||
				typeof Uri.scheme !== "string" ||
				typeof Uri.path !== "string"
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingUri:${Method}`,
				);
			}

			let Handle: number | undefined;

			const RawHandle =
				typeof Payload === "object" ? Payload?.handle : undefined;

			if (typeof RawHandle === "number" && Number.isFinite(RawHandle)) {
				Handle = RawHandle;
			} else if (
				typeof RawHandle === "string" &&
				/^\d+$/.test(RawHandle)
			) {
				Handle = Number(RawHandle);
			}

			if (Handle === undefined) {
				const ExtensionId = String(
					(typeof Payload === "object"
						? (Payload?.extensionId ??
							Payload?.extension ??
							Payload?.authority)
						: undefined) ??
						Uri.authority ??
						"",
				).toLowerCase();

				const Match = UriHandlerEntries().find(
					(Entry) => Entry.ExtensionId.toLowerCase() === ExtensionId,
				);

				if (!Match) {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						`Cocoon:Reverse:MissingHandle:${Method}`,
					);
				}

				Handle = Match.Handle;
			}

			const Urls = ProxyOf(State, "ExtHostUrls");

			return Urls.$handleExternalUri(Handle, Uri);
		},

		Shape: "ExtHostUrls",
	},

	"test.runTests": {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$runControllerTests(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.refreshTests": {
		Kind: "Request",

		Proxy: "$refreshTests",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$refreshTests(
				ControllerIdOf(Payload, "test.refreshTests"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.syncTests": {
		Kind: "Request",

		Proxy: "$syncTests",

		Run: async (_Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$syncTests();
		},

		Shape: "ExtHostTesting",
	},

	"test.configureRunProfile": {
		Kind: "Request",

		Proxy: "$configureRunProfile",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$configureRunProfile(
				ControllerIdOf(Payload, "test.configureRunProfile"),

				ProfileIdOf(Payload, "test.configureRunProfile"),
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.startContinuousRun": {
		Kind: "Request",

		Proxy: "$startContinuousRun",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$startContinuousRun(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.expandTest": {
		Kind: "Request",

		Proxy: "$expandTest",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$expandTest(
				TestIdOf(Payload, "test.expandTest"),

				LevelsOf(Payload),
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.getRelatedCode": {
		Kind: "Request",

		Proxy: "$getCodeRelatedToTest",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getCodeRelatedToTest(
				TestIdOf(Payload, "test.getRelatedCode"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.poll": {
		Kind: "Request",

		Proxy: "$pollTests",

		Run: async (Payload: any) => ({
			events: await WaitForTestEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostTesting",
	},

	"quickInput.poll": {
		Kind: "Request",

		Proxy: "$pollQuickInput",

		Run: async (Payload: any) => ({
			events: await WaitForQuickInputEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.resolveShow": {
		Kind: "Request",

		Proxy: "$resolveShow",

		Run: async (Payload: any) => {
			const Instance = SessionIdOf(Payload, "quickInput.resolveShow");

			const Result = Object.prototype.hasOwnProperty.call(
				Payload ?? {},
				"result",
			)
				? Payload.result
				: (Payload?.value ?? null);

			return {
				resolved: ResolveQuickInputShow(Instance, Result ?? null),
			};
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.resolveInput": {
		Kind: "Request",

		Proxy: "$resolveInput",

		Run: async (Payload: any) => {
			const RequestId = SessionIdOf(Payload, "quickInput.resolveInput");

			const Raw = Object.prototype.hasOwnProperty.call(
				Payload ?? {},
				"value",
			)
				? Payload.value
				: Payload?.result;

			return {
				resolved: ResolveQuickInputInput(
					RequestId,

					Raw === null ? undefined : Raw,
				),
			};
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.validate": CallRoute(
		"Request",

		"ExtHostQuickOpen",

		"$validateInput",

		(Payload: any) => [QuickInputValueOf(Payload)],
	),

	// =====================================================================
	// Mountain document-content / tree / status-bar / commands /
	// authentication / debug reverse requests (non-language-feature families).
	// =====================================================================

	"$provideTextDocumentContent": {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideTextDocumentContent";

			let HandleRaw: any;

			let UriRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					UriRaw = Payload[1];
				} else {
					UriRaw = Payload[0];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.handle ?? Payload.providerHandle;

				UriRaw =
					Payload.uri ??
					Payload.uriComponents ??
					Payload.resource;
			}

			if (HandleRaw === undefined || HandleRaw === null) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandle:${Method}`,
				);
			}

			const Handle = HandleOf({ handle: HandleRaw }, Method);

			const Uri = RequiredUriOf(UriRaw, Method);

			const Providers = ProxyOf(
				State,

				"ExtHostDocumentContentProviders",
			);

			return Providers.$provideTextDocumentContent(Handle, Uri);
		},

		Shape: "ExtHostDocumentContentProviders",
	},

	"$provideTreeChildren": {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideTreeChildren";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const ItemHandle = TreeItemHandleOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				ViewId,

				ItemHandle ? [ItemHandle] : undefined,
			);

			return { items: TreeChildrenOf(Result) };
		},

		Shape: "ExtHostTreeViews",
	},

	"ExtHostTreeView$getChildren": {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostTreeView$getChildren";

			const ViewIdRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.view_identifier ??
					Payload?.viewID);

			if (
				(typeof ViewIdRaw !== "string" &&
					typeof ViewIdRaw !== "number") ||
				String(ViewIdRaw).length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewId:${Method}`,
				);
			}

			const ItemHandle = TreeItemHandleOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				String(ViewIdRaw),

				ItemHandle ? [ItemHandle] : undefined,
			);

			return TreeChildrenOf(Result);
		},

		Shape: "ExtHostTreeViews",
	},

	"ExtHostStatusBar$ProvideStatusbarTooltip": {
		Kind: "Request",

		Proxy: "$provideTooltip",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostStatusBar$ProvideStatusbarTooltip";

			const Raw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.entryId ?? Payload?.id ?? Payload);

			const EntryId =
				typeof Raw === "string"
					? Raw
					: typeof Raw === "number" && Number.isFinite(Raw)
						? String(Raw)
						: "";

			if (EntryId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingEntryId:${Method}`,
				);
			}

			const StatusBar = ProxyOf(State, "ExtHostStatusBar");

			return StatusBar.$provideTooltip(
				EntryId,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostStatusBar",
	},

	"ExtHostCommands$ExecuteContributedCommand": {
		Kind: "Request",

		Proxy: "$executeContributedCommand",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostCommands$ExecuteContributedCommand";

			let IdRaw: any;

			let ArgsRaw: any;

			if (Array.isArray(Payload)) {
				IdRaw = Payload[0];

				ArgsRaw = Payload.length > 1 ? Payload[1] : undefined;
			} else if (Payload && typeof Payload === "object") {
				IdRaw =
					Payload.id ??
					Payload.commandId ??
					Payload.command;

				ArgsRaw = Payload.arguments ?? Payload.args;
			}

			if (typeof IdRaw !== "string" || IdRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingCommandId:${Method}`,
				);
			}

			let Args: any[];

			if (ArgsRaw === undefined || ArgsRaw === null) {
				Args = [];
			} else if (Array.isArray(ArgsRaw)) {
				Args = ArgsRaw;
			} else {
				Args = [ArgsRaw];
			}

			const Commands = ProxyOf(State, "ExtHostCommands");

			return Commands.$executeContributedCommand(IdRaw, ...Args);
		},

		Shape: "ExtHostCommands",
	},

	"ExtHostAuthentication$getSession": {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostAuthentication$getSession";

			const Args = Array.isArray(Payload)
				? Payload
				: [
						Payload?.providerId ?? Payload?.provider,

						Payload?.scopes,

						Payload?.options,
					];

			const ProviderId = Args[0];

			if (
				typeof ProviderId !== "string" ||
				ProviderId.length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderId:${Method}`,
				);
			}

			const Scopes = Array.isArray(Args[1]) ? Args[1] : [];

			const Options =
				Args[2] &&
				typeof Args[2] === "object" &&
				!Array.isArray(Args[2])
					? { ...Args[2] }
					: {};

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			const Sessions = await Authentication.$getSessions(
				ProviderId,

				Scopes,

				Options,
			);

			return Array.isArray(Sessions) && Sessions.length > 0
				? Sessions[0]
				: null;
		},

		Shape: "ExtHostAuthentication",
	},

	"ExtHostAuthentication$getAccounts": {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostAuthentication$getAccounts";

			const ProviderId = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.providerId ??
					Payload?.provider ??
					Payload);

			if (
				typeof ProviderId !== "string" ||
				ProviderId.length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderId:${Method}`,
				);
			}

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			const Sessions = await Authentication.$getSessions(
				ProviderId,

				[],

				{},
			);

			const Accounts = new Map<string, any>();

			for (const Session of Array.isArray(Sessions) ? Sessions : []) {
				const Account = Session?.account;

				if (
					Account &&
					typeof Account === "object" &&
					typeof Account.id === "string" &&
					Account.id.length > 0 &&
					!Accounts.has(Account.id)
				) {
					Accounts.set(Account.id, { ...Account });
				}
			}

			return [...Accounts.values()];
		},

		Shape: "ExtHostAuthentication",
	},

	"ExtHostDebug$resolveDebugConfiguration": {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$resolveDebugConfiguration";

			let HandleRaw: any;

			let FolderRaw: any;

			let Configuration: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 3) {
					HandleRaw = Payload[0];

					FolderRaw = Payload[1];

					Configuration = Payload[2];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw =
					Payload.configProviderHandle ?? Payload.handle;

				FolderRaw = Payload.folderUri ?? Payload.folder;

				Configuration =
					Payload.debugConfiguration ??
					Payload.configuration ??
					Payload.config;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const FolderUri =
				FolderRaw === undefined || FolderRaw === null
					? undefined
					: RequiredUriOf(FolderRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfiguration(
				Handle,

				FolderUri,

				Configuration ?? {},

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$createDebugAdapterDescriptor": {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$createDebugAdapterDescriptor";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					SessionRaw = Payload[1];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw =
					Payload.adapterFactoryHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDtoOf(SessionRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugAdapter(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	// =====================================================================
	// Mountain remote file-system provider bridge (remote-fs-bridge):
	// fs.* -> ExtHostFileSystem.$stat/$readdir/$readFile/$writeFile/
	// $mkdir/$delete/$rename/$copy.
	// =====================================================================

	"fs.stat": {
		Kind: "Request",

		Proxy: "$stat",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.stat";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$stat(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.readdir": {
		Kind: "Request",

		Proxy: "$readdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readdir";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$readdir(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.readFile": {
		Kind: "Request",

		Proxy: "$readFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readFile";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			const Result = await FileSystem.$readFile(Handle, Resource);

			return EncodeBufferReply(Result);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.writeFile": {
		Kind: "Request",

		Proxy: "$writeFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.writeFile";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Record = Array.isArray(Payload) ? undefined : Payload;

			const RawContent = Record
				? (Record.content ?? Record.data)
				: Array.isArray(Payload)
					? Payload[2]
					: undefined;

			const Bytes = DecodeBase64Bytes(RawContent, Method);

			const Content = await WrapVSBuffer(Bytes);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$writeFile(
				Handle,

				Resource,

				Content,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.mkdir": {
		Kind: "Request",

		Proxy: "$mkdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.mkdir";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$mkdir(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.delete": {
		Kind: "Request",

		Proxy: "$delete",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.delete";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$delete(Handle, Resource, Options);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.rename": {
		Kind: "Request",

		Proxy: "$rename",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.rename";

			const Handle = FsHandleOf(Payload, Method);

			const OldUri = FsUriOf(
				Payload,

				["oldUri", "source", "from"],

				Method,
			);

			const NewUri = FsUriOf(
				Payload,

				["newUri", "target", "to"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$rename(
				Handle,

				OldUri,

				NewUri,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.copy": {
		Kind: "Request",

		Proxy: "$copy",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.copy";

			const Handle = FsHandleOf(Payload, Method);

			const OldUri = FsUriOf(
				Payload,

				["oldUri", "source", "from"],

				Method,
			);

			const NewUri = FsUriOf(
				Payload,

				["newUri", "target", "to"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$copy(
				Handle,

				OldUri,

				NewUri,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	...LanguageFeatureRequests(),
};

/** Bound reverse dispatcher for one ext-host RPC connection. */
export interface ReverseDispatcher {

	Request(Method: string, Parameters: string): Promise<string>;

	Notification(Method: string, Parameters: string): Promise<void>;
}

/** Wraps a handler failure while preserving explicit `GrpcError`s. */
function WrapFailure(Method: string, Failure: unknown): GrpcError {

	if (Failure instanceof GrpcError) {
		return Failure;
	}

	const Detail =
		Failure instanceof Error ? Failure.message : String(Failure);

	return new GrpcError(
		GrpcStatus.Internal,

		`Cocoon:Reverse:Failed:${Method}:${Detail}`,
	);
}

/** Creates the state used by the reverse dispatcher. */
function CreateState(RPC: any, ExtHostContext: any): ReverseState {

	return {
		Configuration: undefined,

		Documents: new Map<string, string[]>(),

		ExtHostContext,

		PendingDispose: new Set<string>(),

		PendingVisibility: new Map<string, boolean>(),

		RPC,

		ResolvedViews: new Set<string>(),

		Workspace: undefined,

		WorkspaceSeeded: false,
	};
}

/** Dispatches one request; returns the JSON text for `GenericResponse.Result`. */
export async function DispatchRequest(
	State: ReverseState,

	Method: string,

	Parameters: string,
): Promise<string> {

	const Route = ReverseRequests[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnmappedRequest:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	try {
		const Result = await Route.Run(Payload, State);

		return JSON.stringify(Result ?? null);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
}

/** Dispatches one notification; resolves after the ext-host proxy call. */
export async function DispatchNotification(
	State: ReverseState,

	Method: string,

	Parameters: string,
): Promise<void> {

	const Route = ReverseNotifications[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.Unimplemented,

			`Cocoon:Reverse:UnmappedNotification:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	try {
		await Route.Run(Payload, State);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
}

/** Creates a bound reverse dispatcher for `RPC` and `ExtHostContext`. */
export function CreateReverse(
	RPC: any,

	ExtHostContext: any,
): ReverseDispatcher {

	if (!RPC || typeof RPC.getProxy !== "function") {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			"Cocoon:Reverse:Rpc:Unavailable",
		);
	}

	const State = CreateState(RPC, ExtHostContext);

	return {
		Notification: (Method: string, Parameters: string) =>
			DispatchNotification(State, Method, Parameters),

		Request: (Method: string, Parameters: string) =>
			DispatchRequest(State, Method, Parameters),
	};
}
