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
 *     `{ configuration, change }` (also accepts `data`, a bare configuration
 *     object, or the positional `[configuration, change]` shape); the last
 *     accepted configuration and its canonical signature are remembered on the
 *     dispatcher. Identical consecutive accepts (the provider write and the
 *     track sender both report one update) are acknowledged without a second
 *     ext-host call.
 *   - `configuration.change` -> legacy sender whose provider write already sent
 *     the full `configuration.changed`: a payload carrying full configuration
 *     data is applied like `configuration.changed` with the same duplicate
 *     suppression; a keys-only payload is acknowledged without a second
 *     `$acceptConfigurationChanged`.
 *   - `$acceptConfigurationChanged` / `$initializeConfiguration` -> vanilla
 *     workbench aliases for `ExtHostConfiguration.$acceptConfigurationChanged`
 *     and `$initializeConfiguration`; accept `{ configuration, change }`,
 *     `{ data, change }`, a bare configuration object, or the positional
 *     `[configuration, change]` / `[configuration]` shapes. The configuration
 *     state machine is Initialized (`$initializeConfiguration`) ->
 *     ValueUpdated (Mountain provider write) -> ConfigurationChanged (one
 *     full snapshot + change), with duplicate senders de-duplicated.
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
 *     `test.startContinuousRun` starts `$startContinuousRun(requests, CancellationTokenStub)`
 *     and returns immediately (the ext-host call resolves only on cancellation);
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
 *     `{ lineNumber, column }`, hover forwards an optional `Args[3]` context
 *     (otherwise `undefined`), other missing contexts become `{}` (completion,
 *     signature help, references, code actions, inline values, inline
 *     completions, structural diff, folding), and every call ends with
 *     `CancellationTokenStub`. `$prepareCallHierarchy` /
 *     `$prepareTypeHierarchy` and their legacy `$prepareCallHierarchyItems` /
 *     `$prepareTypeHierarchyItems` aliases all map to
 *     `$prepareCallHierarchy` / `$prepareTypeHierarchy`; `$provideFileDecoration` maps to
 *     `ExtHostDecorations.$provideDecorations(handle, [{ id, uri }], token)`
 *     and unwraps `[propagate, tooltip, badge, color]` into
 *     `{ propagate, tooltip, badge, color }`; `$provideDocumentSemanticTokens`
 *     forwards an optional `Args[2]` previous result id (number, numeric
 *     string or DTO field, else `0`), and semantic-token replies (VSBuffer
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
 *   - Extension pseudoterminal input/lifecycle (wave 3) -> the full workbench
 *     terminal reverse surface, appended as `TerminalNotifications()` /
 *     `TerminalRequests()` and accepted under both the wire name and the
 *     `ExtHostTerminalService$<method>` /
 *     `ExtHostTerminalShellIntegration$<method>` alias:
 *     `$acceptProcessInput(id, data)`,
 *     `$acceptProcessShutdown(id, immediate)`,
 *     `$acceptProcessRequestCwd(id)`, `$acceptProcessRequestInitialCwd(id)`,
 *     `$acceptProcessResize(id, cols, rows)`,
 *     `$acceptProcessAckDataEvent(id, charCount)`,
 *     `$acceptProcessRequestLatency(id)` (request),
 *     `$acceptTerminalSelection(id, selection)`,
 *     `$acceptDefaultProfile(profile, automationProfile)`,
 *     `$acceptTerminalShellType(id, shellType)`,
 *     `$acceptTerminalDimensions(id, cols, rows)`,
 *     `$acceptTerminalMaximumDimensions(id, cols, rows)`,
 *     `$acceptTerminalTitleChange(id, name)`,
 *     `$acceptTerminalProcessId(id, processId)`,
 *     `$activateLink(terminalId, linkId)`, `$acceptTerminalInteraction(id)`,
 *     `$initEnvironmentVariableCollections(collections)`,
 *     `$startExtensionTerminal(id, initialDimensions)` (request),
 *     `$provideLinks(terminalId, line)` (request),
 *     `$provideTerminalCompletions(id, options, token)` (request),
 *     `$provideTerminalQuickFixes(id, matchResult, token)` (request),
 *     `$createContributedProfileTerminal(id, options)` (request), plus the
 *     shell-integration `$shellIntegrationChange(id, supportsExecuteCommandApi)`,
 *     `$cwdChange(id, cwd)`, `$shellExecutionStart(id,
 *     supportsExecuteCommandApi, commandLine, confidence, isTrusted, cwd)`,
 *     `$shellExecutionEnd(id, commandLine, confidence, isTrusted, exitCode)`,
 *     `$shellExecutionData(id, data)`,
 *     `$shellEnvChange(id, keys, values, isTrusted)` and `$closeTerminal(id)`.
 *     Payloads accept both positional arrays (`[id, ...]`, the Sky xterm /
 *     `localPty:*` shape) and object records (`{ id, ... }`, the workbench
 *     `mainThreadTerminalService` shape). A per-dispatcher terminal mirror
 *     records ids from `$acceptTerminalOpened` and retires them on
 *     `$acceptTerminalClosed`/`$acceptTerminalProcessExit`; id-targeted routes
 *     answer `Cocoon:Reverse:UnknownTerminalId:<method>` for never-opened or
 *     already-closed ids.
 *   - Task notifications (`ExtHostTaskService$onWillStartTask`,
 *     `ExtHostTaskService$onDidStartTask`, `$onDidStartTaskProcess`,
 *     `$onDidEndTaskProcess`, `$onDidEndTask`, plus the `ExtHostTask$*`
 *     aliases) -> `ExtHostTask` (`$onWillStartTask`, `$onDidStartTask`,
 *     `$onDidStartTaskProcess`, `$onDidEndTaskProcess`, `$OnDidEndTask` —
 *     note the capital `O` on the vanilla end-task method); single-element
 *     process payloads are unwrapped.
 *   - Task provider flow (`ExtHostTaskService$fetchTasks` / `$executeTask` /
 *     `$getTaskExecution` / `$terminateTask` and the `ExtHostTask$*` aliases)
 *     adapts Mountain's legacy MainThreadTask reverse names to the vanilla
 *     `ExtHostTask` side: `fetchTasks` calls `$provideTasks(handle, validTypes)`
 *     for every registered provider and merges the `{ tasks }` DTOs,
 *     `executeTask` emits `$onWillStartTask`/`$onDidStartTask`, `terminateTask`
 *     emits `$onDidEndTaskProcess`/`$OnDidEndTask`, and `getTaskExecution`
 *     resolves a task through `$provideTasks` when the payload carries no id.
 *     Provider handles come from the payload's `providers` list (Mountain's
 *     `FeatureState::Tasks` registry) or, when absent, from
 *     `Protocol/Relay`'s `TaskProviderEntries()` capture.
 *   - Authentication notifications/requests -> `ExtHostAuthentication`:
 *     `$onDidChangeAuthenticationSessions(id, label, filter)` for
 *     `$onDidChangeAuthenticationSessions`, and
 *     `ExtHostAuthentication$getSession` / `ExtHostAuthentication$getAccounts`
 *     call vanilla `$getSessions(providerId, scopes, options)` (returning the
 *     first session, or accounts derived from the sessions).
 *   - Debug flow: the vanilla `ExtHostDebugService$*` proxy names are the
 *     primary reverse routes and Mountain's legacy `ExtHostDebug$*` names stay
 *     as aliases. Session notifications
 *     (`ExtHostDebugService$acceptDebugSessionStarted` /
 *     `$acceptDebugSessionTerminated`, legacy
 *     `ExtHostDebug$onDidStartDebugSession` / `$onDidTerminateDebugSession`)
 *     call `ExtHostDebugService.$acceptDebugSessionStarted` /
 *     `$acceptDebugSessionTerminated`. Configuration resolution
 *     (`ExtHostDebugService$resolveDebugConfiguration`, legacy
 *     `ExtHostDebug$resolveDebugConfiguration`) calls
 *     `$resolveDebugConfiguration(handle, folderUri, configuration,
 *     CancellationTokenStub)`, `ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables`
 *     (legacy `ExtHostDebug$...` alias) calls the matching ext-host method, and
 *     `ExtHostDebugService$provideDebugConfigurations` /
 *     `$substituteVariables` map to their ext-host counterparts. Adapter setup
 *     (`ExtHostDebugService$provideDebugAdapter`, legacy
 *     `ExtHostDebug$createDebugAdapterDescriptor`) calls
 *     `$provideDebugAdapter(handle, sessionDto)`. `ExtHostDebugService$startDASession`
 *     / `$stopDASession` / `$sendDAMessage` (legacy `ExtHostDebug$*` aliases,
 *     plus `ExtHostDebug$sendDAPRequest` -> `$sendDAMessage`) map to the
 *     matching ext-host methods. All of them receive the numeric
 *     provider/factory/adapter handles Mountain stores in `DebugState`; the
 *     session DTO carries `{ id, type, name, folderUri, configuration }` with
 *     `folderUri` normalized to URI components for `URI.revive`.
 *   - Tree interaction notifications (`$treeView:selectionChanged`,
 *     `$treeView:collapseElement`, `$treeView:expandElement`,
 *     `$treeView:visibilityChanged`) -> `ExtHostTreeViews.$setSelectionAndFocus`,
 *     `$setExpanded(viewId, handle, false/true)` and
 *     `$setVisible(viewId, visible)`.
 *   - Tree child requests (`$getChildren` -> `{ items }`, Mountain's current
 *     wire name with `[viewId]` / `[viewId, [handle]]` positional payloads;
 *     `$provideTreeChildren` -> `{ items }` and `ExtHostTreeView$getChildren`
 *     -> array as legacy aliases) call
 *     `ExtHostTreeViews.$getChildren(viewId, [handle]?)` and adapt the vanilla
 *     tuple reply (`[[index, ...items]]`) to Mountain's
 *     `{ handle, label, isCollapsed, collapsibleState, icon, ... }` items.
 *   - `ExtHostStatusBar$ProvideStatusbarTooltip` ->
 *     `ExtHostStatusBar.$provideTooltip(entryId, CancellationTokenStub)`;
 *     `ExtHostCommands$ExecuteContributedCommand` ->
 *     `ExtHostCommands.$executeContributedCommand(id, ...args)`.
 *   - `$provideTextDocumentContent` ->
 *     `ExtHostDocumentContentProviders.$provideTextDocumentContent(handle, uri)`;
 *     Mountain sends `[handle, uriComponents]` using the handle stored from
 *     `$registerTextContentProvider`; a legacy handle-less `[uriComponents]`
 *     payload still answers
 *     `Cocoon:Reverse:MissingHandle:$provideTextDocumentContent`. The vanilla
 *     `ExtHostDocumentContentProviders$provideTextDocumentContent` alias is
 *     accepted and dispatches through the same route.
 *   - Legacy Mountain event/request shims -> vanilla proxies (all names are
 *     accepted as Mountain sends them):
 *     `$fileWatcher:event` and vanilla `$onFileEvent` ->
 *     `ExtHostFileSystemEventService.$onFileEvent({ session?, created,
 *     changed, deleted })`: both the vanilla/Mountain-current per-kind URI
 *     arrays (`{ created, changed, deleted }`, with `session` from the
 *     payload or the `fs-event-<session>` handle) and the legacy
 *     `{ handle, kind, path }` payload are normalized (a path becomes a
 *     `file:` URI; malformed session/handle/kind values answer explicit
 *     `Cocoon:Reverse:InvalidFileEvent*` errors); `$acceptDiagnosticsChanged` (legacy
 *     `{ owner, uris, entries }`) and `$acceptMarkersChange` (vanilla
 *     `[[uriComponents, markers], ...]`, also accepting `{ data }` /
 *     `{ entries }` wrappers) both map to
 *     `ExtHostDiagnostics.$acceptMarkersChange([[uriComponents, markers], ...])`
 *     with normalized URI components, full marker DTOs (severity, 1-based
 *     range, message, source, code, tags, relatedInformation, modelVersionId)
 *     and one deduplicated pair per changed URI;
 *     `$acceptVisibleEditorsChanged` -> `ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta`
 *     with synthetic `addedEditors`/`removedEditors`; `$acceptTabsChanged` ->
 *     `ExtHostEditorTabs.$acceptEditorTabModel(tabGroups)`;
 *     `$acceptVisibleRangesChanged` / `$acceptTextEditorOptionsChanged` /
 *     `window.didChangeTextEditorSelection` ->
 *     `ExtHostEditors.$acceptEditorPropertiesChanged(id, { visibleRanges | options | selections })`;
 *     `$acceptTextEditorDiffInformationChanged` ->
 *     `ExtHostEditors.$acceptEditorDiffInformation(id, diffInformation)` with
 *     Monaco `ILineChange` ranges converted to exclusive tuples;
 *     `$acceptTextEditorViewColumnChanged` ->
 *     `ExtHostEditors.$acceptEditorPositionData({ [id]: viewColumn - 1 })`;
 *     `window.didChangeActiveTextEditor` ->
 *     `ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta({ newActiveEditor })`
 *     plus a selection property update; `ExtHostTreeView$getTreeItem` ->
 *     `ExtHostTreeViews.$resolve(viewId, handle, CancellationTokenStub)` and
 *     `TreeItemOf`; `ExtHostTesting$runControllerTests` /
 *     legacy `ExtHostTesting$runTests` -> `ExtHostTesting.$runControllerTests(reqs, CancellationTokenStub)`;
 *     `ExtHostWebviewPanels$deserializeWebviewPanel` accepts the legacy
 *     `[viewType, null, state]` / `[handle, viewType, initData, position]`
 *     shapes and mints a UUID handle when absent.
 *   - Wave 3 editor/selection/active-editor/tab flow (`Protocol/EditorFlow.ts`)
 *     registers the vanilla workbench names
 *     `ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta`,
 *     `ExtHostEditors$acceptEditorPropertiesChanged`,
 *     `ExtHostEditors$acceptEditorPositionData`,
 *     `ExtHostEditors$acceptEditorDiffInformation`,
 *     `ExtHostEditors$acceptEditorVisibleRangesChanged` and
 *     `ExtHostEditorTabs$acceptEditorTabModel` / `$acceptTabGroupUpdate` /
 *     `$acceptTabOperation`, and maps the legacy names
 *     `$acceptModelAdded` / `$acceptModelRemoved` /
 *     `$acceptVisibleEditorsChanged` / `$acceptTabsChanged` /
 *     `$acceptVisibleRangesChanged` / `$acceptTextEditorOptionsChanged` /
 *     `$acceptTextEditorDiffInformationChanged` /
 *     `$acceptTextEditorViewColumnChanged` /
 *     `window.didChangeTextEditorSelection` /
 *     `window.didChangeActiveTextEditor` (plus
 *     `$acceptEditorVisibleRangesChanged`) to the same handlers. One
 *     `EditorFlowState` on the `ReverseState` tracks documents, editors
 *     (`id -> { uri, viewColumn, selections, options, visibleRanges,
 *     diffInfo }`), visible editors, active editor and tab groups/tabs; the
 *     state machine is DocumentOpened -> EditorAttached -> Active ->
 *     PropertiesChanged -> EditorDetached, with explicit `UnknownEditor` /
 *     `UnknownDocument` / `UnknownTabGroup` / `UnknownTab` errors for
 *     id-addressed vanilla calls.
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
 *   `extensionHost.reload`, `$acceptCommandExecuted` (this ext host has no
 *   executed-command event on `ExtHostCommands`),
 *   `ExtHostWebviewPanels$serializeAllWebviewPanels` (no ext-host serialize
 *   method), and Wind's Node-tier channel methods
 *   (`commands:execute`, `localPty:start`, `url:openExternal`, `scm:*`,
 *   `debug:*`, `tasks:*`, `auth:*`).
 * - `fs.stat` / `fs.readdir` / `fs.readFile` / `fs.writeFile` / `fs.mkdir` /
 *   `fs.delete` / `fs.rename` / `fs.copy` (Mountain's remote file-system
 *   provider bridge) -> `ExtHostFileSystem.$stat`/`$readdir`/`$readFile`/
 *   `$writeFile`/`$mkdir`/`$delete`/`$rename`/`$copy` with `{ handle,
 *   resource | oldUri/newUri, options }`. `fs.readFile` encodes the ext host's
 *   `VSBuffer` reply as `{ buffer: "<base64>" }`; `fs.writeFile` decodes
 *   `content` base64 into a real `VSBuffer` loaded from the Rest output so the
 *   ext-host `RPCProtocol` serializes it as an `ArgType.VSBuffer`.
 *   `fs.watch` / `fs.unwatch` / `fs.open` / `fs.close` / `fs.read` / `fs.write`
 *   -> `ExtHostFileSystem.$watch`/`$unwatch`/`$open`/`$close`/`$read`/`$write`
 *   with `{ handle, session | fd, resource | pos, options | length, data }`;
 *   `fs.read` returns the same `{ buffer: "<base64>" }` envelope as
 *   `fs.readFile`, and `fs.write` decodes `data` base64 into a real `VSBuffer`.
 *   `fs.acceptProviderInfos` `{ uri, capabilities }` ->
 *   `ExtHostFileSystemInfo.$acceptProviderInfos(uri, capabilities)`.
 * - Decoration and URI provider handles are only known after the ext host
 *   relays its registration through `Protocol/Relay`; `decorations.provide`
 *   falls back to probing handles `0..15`, while `uri.handle` without a handle
 *   or a matching captured registration throws `Cocoon:Reverse:MissingHandle`.
 * - Decoration change notifications (`MainThreadDecorationsShape.$onDidChange`)
 *   are not pushed to Sky by this table; Sky refreshes its provider on
 *   file/SCM/document events and may call `decorations.provide` again.
 * - `test.poll` returns raw serialized diff ops from `publishDiff`; the Sky
 *   bridge owns reviving them for `ITestService.publishDiff`.
 * - `test.startContinuousRun` is fire-and-forget: the ext-host method waits for
 *   its cancellation token, and no reverse cancellation channel exists, so the
 *   run cannot be stopped from Sky and its promise stays pending.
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
 *   `onDidChangeConfiguration` twice for one change. A legacy sender that never
 *   sends a full snapshot therefore cannot fire `onDidChangeConfiguration`.
 * - Duplicate suppression compares canonical `(configuration, change)`
 *   signatures: two consecutive legitimate updates that produce byte-identical
 *   snapshots and changes are treated as one event. This is the tradeoff for
 *   de-duplicating the provider write and the track sender without an event id.
 * - `$deltaWorkSpaceFolders` without a `workspace` field can only be applied
 *   to a workspace seeded from `LAND_INIT_DATA_FILE`; with neither, added
 *   folders create a minimal untitled workspace and an empty delta is a no-op.
 * - `ExtHostCustomEditors$resolveCustomEditor` receives no `initData` from
 *   Mountain's legacy notification, so it synthesizes empty `contentOptions`
 *   and `options` and a `0` editor position; the extension still resolves the
 *   provider but the webview starts with no panel title/options.
 * - Language-feature coverage is the `$provide*`/`$prepare*` set in Mountain's
 *   `Provide_Method` table plus `$resolveRenameLocation`,
 *   `$provideFileDecoration`, `$prepareCallHierarchy` /
 *   `$prepareTypeHierarchy` and their `*Items` aliases. Current Mountain still
 *   sends the ambiguous
 *   fallback names `$provideCallHierarchy` and `$provideTypeHierarchy` for
 *   call/type hierarchy (the payload carries no incoming/outgoing or
 *   supertype/subtype direction), so those stay unmapped.
 * - `$provideTextDocumentContent` requires a provider handle. Mountain's
 *   `OpenDocument` sends the handle stored from `$registerTextContentProvider`;
 *   a legacy handle-less payload answers `MissingHandle` explicitly.
 * - The debug configuration, adapter and DAP routes
 *   (`ExtHostDebugService$resolveDebugConfiguration`,
 *   `$resolveDebugConfigurationWithSubstitutedVariables`,
 *   `$provideDebugConfigurations`, `$provideDebugAdapter`, `$startDASession`,
 *   `$stopDASession`, `$sendDAMessage`, `$substituteVariables` and their
 *   legacy `ExtHostDebug$*` aliases) answer `MissingHandle` when a sender
 *   omits the numeric provider/factory/adapter handle, and
 *   `MissingSessionId` when a session DTO has no id. Mountain's
 *   `StartDebugging` sends the handles stored in `DebugState`, the folder URI,
 *   and skips the provider call when no provider is registered.
 *   `ExtHostDebug$sendDAPRequest` requires a numeric adapter handle in its
 *   payload and calls `$sendDAMessage`; `StartDebugging`/`SendCommand`/
 *   `StopDebugging` use `$startDASession` / `$sendDAMessage` / `$stopDASession`
 *   for `implementation` descriptors and the stdio path for executable
 *   adapters. The reverse layer only validates that handles are numeric; it
 *   does not verify that a handle was registered for the debug type (Mountain
 *   owns that invariant through `DebugState`).
 * - Synthetic editor ids are per dispatcher and only created for documents
 *   mirrored by `$acceptModelAdded`: `$acceptVisibleEditorsChanged` and the
 *   editor property/position/diff shims drop URIs whose document is unknown.
 *   The ids are never shared with the ext host's own editor ids, and a new
 *   dispatcher forgets the mirror.
 * - A visible URI whose document was not yet announced with
 *   `$acceptModelAdded` is skipped; a later `$acceptModelAdded` does not
 *   replay it into the visible-editor set until the next visible-editor
 *   snapshot.
 * - Wave 3 editor flow: explicit-id vanilla routes raise
 *   `Cocoon:Reverse:UnknownEditor` / `UnknownDocument` / `UnknownTabGroup` /
 *   `UnknownTab` for ids that were not announced first; legacy URI-keyed
 *   events for documents never announced with `$acceptModelAdded` (and
 *   non-text visible URIs) are skipped because no ext-host editor can be
 *   attached without a document. Sky's tab snapshot carries no
 *   active-tab/dirty/pin/preview flags, so the active tab is inferred from the
 *   active editor URI and the other flags default to `false`; empty tab
 *   snapshots are recorded but not forwarded.
 * - `$acceptTextEditorDiffInformationChanged` uses the payload's
 *   `documentVersion` or `0`; because the dispatcher does not mirror document
 *   versions, `TextEditorDiffInformation.isStale` can report true even for a
 *   current document.
 * - `$acceptTabsChanged` maps to the full `$acceptEditorTabModel` resync:
 *   vanilla fires `onDidChangeTabGroups` (not `onDidChangeTabs`) for a full
 *   model replacement. An empty `groups` array is ignored because vanilla
 *   asserts an active group.
 * - `$acceptDiagnosticsChanged` / `$acceptMarkersChange` keep the full marker
 *   fields (`severity`/`message`/1-based range/`source`/`code`/`tags`, plus
 *   `relatedInformation` and `modelVersionId` when present). Markers with an
 *   empty message are skipped because vanilla `Diagnostic` rejects them.
 *   `relatedInformation[].resource` is normalized to URI components, which
 *   the in-process ext-host RPC (no URI transformer) does not revive into a
 *   `URI` instance. One deduplicated pair per URI is forwarded so
 *   `onDidChangeDiagnostics` fires once per changed URI; an empty pair list is
 *   not sent. A `Diagnostic.Clear` now snapshots the owner's prior URIs on
 *   Mountain and sends an empty marker array for each.
 * - `$acceptMarkersChange` populates the ext host's `_generated_mirror`
 *   collection. Because all Land extensions share one ext host, a reporting
 *   extension's own collection and the mirror can both hold its markers, so
 *   `languages.getDiagnostics(uri)` may aggregate duplicates. Vanilla
 *   `MainThreadDiagnostics` avoids this by filtering markers whose `origin`
 *   equals the target ext-host id, which Mountain does not track.
 * - `ExtHostTesting$runControllerTests` / `ExtHostTesting$runTests` call
 *   vanilla `$runControllerTests(reqs, token)`, whose reply is only a
 *   per-request `{}` / `{ error }` envelope. The route maps an `error` to one
 *   synthetic `Errored` `TestResult` and returns `[]` for successful requests;
 *   detailed test results stream through `MainThreadTesting` only when the
 *   request carries a `runId` (Mountain sends its `RunIdentifier`); the
 *   `TestProvider` reply itself never carries per-test results. A profile id
 *   is required (Mountain resolves it from the request or the published
 *   profiles).
 * - `$fileWatcher:event` / `$onFileEvent` handles that are not
 *   `fs-event-<numeric>` are delivered without a `session`, so the ext host
 *   offers them to every glob watcher (the vanilla dispatcher enforces base
 *   URI/glob matching); a malformed `fs-event-` handle answers
 *   `Cocoon:Reverse:InvalidFileEventHandle:<method>` and a non-URL `path` is
 *   converted with `pathToFileURL`.
 *   The watcher state machine and ignore flags live in Mountain's
 *   `FileWatcherProvider` (per-handle `WatchFilter`, alias fan-out, disposal)
 *   and in the vanilla ext-host `FileSystemWatcher` (session/base-URI/glob and
 *   `ignore*Events` filtering); this module only normalizes the event payload
 *   and derives session/handle matching. Vanilla uncorrelated `$watch` does
 *   not transmit ignore flags, so the ext host applies them locally.
 * - `ExtHostTreeView$getTreeItem` maps to `ExtHostTreeViews.$resolve`, which
 *   returns `undefined` when the provider has no `resolveTreeItem`; the
 *   adapted `TreeItemOf` result is then `undefined`.
 * - `ExtHostWebviewPanels$deserializeWebviewPanel` accepts the legacy
 *   `[viewType, null, state]` shape by minting a UUID handle and an empty
 *   title/options `initData`; the ext host still requires a serializer
 *   registered for `viewType`.
 * - `window.didChangeActiveTextEditor` with an empty URI sends
 *   `newActiveEditor: null`; a URI whose document was never mirrored is
 *   ignored instead of creating a broken editor.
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
 *   forgets pending view state, the cached configuration and its
 *   signature/initialized mirror, the workspace, the mirrored document lines,
 *   the synthetic editor/visibility mirror and the terminal mirror (opened ids,
 *   lifecycle phases and cached default profiles).
 * - Task provider handles are captured process-wide by `Protocol/Relay`
 *   (`TaskProviderEntries`) and are not reset by a new `CreateReverse`; the
 *   Mountain `FeatureState::Tasks` registry is the authoritative list and the
 *   Relay capture is the fallback for payloads that omit `providers`.
 * - A task started through the reverse `executeTask` route passes
 *   `terminalId` `0` unless the payload supplies one; vanilla custom-execution
 *   tasks attach their PTY to that terminal id. The custom-execution callback
 *   itself is driven by the ext host's `$onDidStartTask`, and the reverse
 *   route does not await the task's completion.
 * - `fetchTasks` throws `Cocoon:Reverse:TaskProviderFailed:fetchTasks:<detail>`
 *   when at least one provider exists but none answered; it returns `[]` only
 *   when no provider is registered or every selected provider answered. A
 *   filter with a `type` that matches no provider returns `[]`.
 * - Extension pseudoterminal lifecycle is per dispatcher: the terminal mirror
 *   starts empty on a new `CreateReverse` and only learns ids from
 *   `$acceptTerminalOpened`. A sender that skips the opened notification and
 *   calls `$acceptProcessInput`/`$acceptTerminalSelection` directly answers
 *   `Cocoon:Reverse:UnknownTerminalId:<method>`. `$acceptTerminalProcessData`
 *   and the legacy `$acceptTerminal*` shell-integration routes keep their
 *   earlier permissive behavior (unknown ids are forwarded, matching the
 *   vanilla ext host's silent no-op) so existing Mountain senders are not
 *   broken.
 * - `$closeTerminal` is idempotent and intentionally not gated on the mirror:
 *   the workbench and the shell-integration service both fire on dispose, so
 *   `$acceptTerminalClosed` may arrive first; the ext host's `$closeTerminal`
 *   deletes its active integration without requiring a live terminal.
 * - `$acceptTerminalOpened` now forwards `extHostTerminalId` and the
 *   `shellLaunchConfigDto` fields (`executable`, `args`, `cwd`, `env`,
 *   `hideFromUser`, `titleTemplate`) when present, so an extension-owned
 *   `ExtHostTerminal` resolves its numeric id instead of being duplicated. The
 *   current Mountain `TerminalProvider` `$acceptTerminalOpened` payload only
 *   carries `{ id, name, pid }` and `Terminal.CreateTerminal` does not forward
 *   the ext host terminal id, so extension custom-PTY creation still needs the
 *   Mountain sender updated; the reverse side is ready.
 * - `$acceptDefaultProfile` stores the last accepted default and automation
 *   profiles on the mirror and forwards them; ordering (profile before terminal
 *   creation) remains the sender's responsibility because the ext host has no
 *   event to replay an earlier terminal creation.
 * - The native PTY path (`localPty:input`/`localPty:resize` ->
 *   `TerminalProvider::SendTextToTerminal`/`ResizeTerminal`) is intentionally
 *   not merged with the extension-PTY reverse routes: the provider owns only
 *   native PTYs and has no extension-terminal marker, so Sky xterm input for an
 *   extension terminal must be sent to Cocoon as `$acceptProcessInput` (and
 *   resize/selection as `$acceptProcessResize`/`$acceptTerminalSelection`) by
 *   the Sky/Mountain sender rather than through the native provider.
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
	TaskProviderEntries,
	UriHandlerEntries,
	WaitForQuickInputEvents,
	WaitForTestEvents,
} from "./Relay.js";

import { ResolveOut } from "./Rest.js";

import { BuildEditorFlowRoutes } from "./EditorFlow.js";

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

// =========================================================================
// Configuration state machine (wave 3 configuration exit).
// =========================================================================

/** Per-dispatcher configuration state mirror. */
interface ReverseConfigurationMirror {

	/** Whether Reverse forwarded an initial `$initializeConfiguration`. */
	Initialized: boolean;

	/** Signature of the last accepted full `(configuration, change)` pair. */
	Signature: string | undefined;
}

const ConfigurationMirrors = new WeakMap<
	ReverseState,
	ReverseConfigurationMirror
>();

/** Returns (creating on first use) the configuration mirror for `State`. */
function ConfigurationMirrorOf(State: ReverseState): ReverseConfigurationMirror {

	let Mirror = ConfigurationMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			Initialized: false,

			Signature: undefined,
		};

		ConfigurationMirrors.set(State, Mirror);
	}

	return Mirror;
}

/** Canonical JSON text for configuration signatures (sorted object keys). */
function StableConfigurationJson(Value: any): string {

	if (Array.isArray(Value)) {
		return `[${Value.map(StableConfigurationJson).join(",")}]`;
	}

	if (Value && typeof Value === "object") {
		const Keys = Object.keys(Value)
			.filter((Key) => Value[Key] !== undefined)
			.sort();

		return `{${Keys.map(
			(Key) =>
				`${JSON.stringify(Key)}:${StableConfigurationJson(
					Value[Key],
				)}`,
		).join(",")}}`;
	}

	const Text = JSON.stringify(Value);

	return Text === undefined ? "null" : Text;
}

/** Signature of one `(configuration, change)` accept. */
function ConfigurationSignatureOf(Data: any, Change: any): string {

	return StableConfigurationJson({
		change: {
			keys: Array.isArray(Change?.keys) ? Change.keys : [],

			overrides: Array.isArray(Change?.overrides)
				? Change.overrides
				: [],
		},

		configuration: Data,
	});
}

/** Extracts a full configuration from object or positional payloads. */
function ConfigurationDataPayloadOf(Payload: any): any {

	if (Array.isArray(Payload)) {
		for (const Candidate of Payload) {
			const Data = ConfigurationDataOf(Candidate);

			if (Data) return Data;
		}

		return undefined;
	}

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) {
			return ConfigurationDataPayloadOf(Payload.arguments);
		}

		if (Array.isArray(Payload.args)) {
			return ConfigurationDataPayloadOf(Payload.args);
		}
	}

	return ConfigurationDataOf(Payload);
}

/** Extracts a change from object or positional payloads. */
function ConfigurationChangePayloadOf(Payload: any): {
	keys: any[];
	overrides: any[];
} {

	if (Array.isArray(Payload)) {
		const Change = Payload[1];

		if (Array.isArray(Change)) {
			return { keys: [...Change], overrides: [] };
		}

		return {
			keys: Array.isArray(Change?.keys) ? [...Change.keys] : [],

			overrides: Array.isArray(Change?.overrides)
				? [...Change.overrides]
				: [],
		};
	}

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) {
			return ConfigurationChangePayloadOf(Payload.arguments);
		}

		if (Array.isArray(Payload.args)) {
			return ConfigurationChangePayloadOf(Payload.args);
		}
	}

	return ConfigurationChangeOf(Payload);
}

/** Applies one full configuration + change, suppressing duplicate senders. */
async function ApplyAcceptedConfiguration(
	State: ReverseState,
	Data: any,
	Change: { keys: any[]; overrides: any[] },
): Promise<void> {

	const Mirror = ConfigurationMirrorOf(State);

	const Signature = ConfigurationSignatureOf(Data, Change);

	if (Mirror.Signature === Signature) return;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	const Configuration = ProxyOf(State, "ExtHostConfiguration");

	await Configuration.$acceptConfigurationChanged(Data, Change);
}

/** Applies `$initializeConfiguration` once per identical snapshot. */
async function ApplyInitializedConfiguration(
	State: ReverseState,
	Data: any,
): Promise<void> {

	const Mirror = ConfigurationMirrorOf(State);

	const EmptyChange = { keys: [], overrides: [] };

	const Signature = ConfigurationSignatureOf(Data, EmptyChange);

	if (Mirror.Initialized && Mirror.Signature === Signature) return;

	Mirror.Initialized = true;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	const Configuration = ProxyOf(State, "ExtHostConfiguration");

	await Configuration.$initializeConfiguration(Data);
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

/**
 * Normalizes one debug-session DTO
 * (`{ id, type, name, folderUri, configuration }`). `folderUri` is revived
 * by the ext host through `URI.revive`, so a string or legacy URI record is
 * converted to URI components here.
 */
function DebugSessionDtoOf(Payload: any, Method: string): any {

	const Raw = UnwrapValue(Payload);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
		const Id = Raw.id ?? Raw.sessionId;

		const FolderRaw = Raw.folderUri ?? Raw.folder;

		const FolderUri =
			FolderRaw === undefined || FolderRaw === null
				? undefined
				: NormalizeUri(FolderRaw);

		const WithFolder =
			FolderUri &&
			typeof FolderUri === "object" &&
			typeof FolderUri.scheme === "string"
				? { ...Raw, folderUri: FolderUri }
				: Raw;

		if (typeof Id === "string" && Id.length > 0) {
			return { ...WithFolder, id: Id };
		}

		if (typeof Id === "number" && Number.isFinite(Id)) {
			return { ...WithFolder, id: String(Id) };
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
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				// Legacy keys-only sender: the provider write already sent the
				// full `configuration.changed`, so acknowledge without a
				// second accept/event.
				return undefined;
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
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
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:configuration.changed",
				);
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	// =====================================================================
	// Configuration aliases (wave 3): vanilla workbench ExtHostConfiguration
	// notification names. Mountain's legacy `configuration.changed` /
	// `configuration.change` routes remain above; these accept the vanilla
	// `$acceptConfigurationChanged` / `$initializeConfiguration` spellings and
	// share the same duplicate-suppressing state machine.
	// =====================================================================

	"$acceptConfigurationChanged": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$acceptConfigurationChanged",
				);
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"$initializeConfiguration": {
		Kind: "Notification",

		Proxy: "$initializeConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$initializeConfiguration",
				);
			}

			await ApplyInitializedConfiguration(State, Data);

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

			NoteTerminalClosed(State, Id);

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

			NoteTerminalClosed(State, Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	"$acceptTerminalOpened": {
		Kind: "Notification",

		Proxy: "$acceptTerminalOpened",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalOpened";

			const { Id, ExtHostTerminalId, Name, LaunchConfig, Pid } =
				TerminalOpenedOf(Payload, Method);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalOpened(
				Id,

				ExtHostTerminalId,

				Name,

				LaunchConfig,
			);

			NoteTerminalOpened(State, Id);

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

	// =====================================================================
	// Legacy Mountain event shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): file-watcher events, diagnostics mirror,
	// editor properties/position/diff, tab model and active/selection pushes.
	// Mountain's legacy method names and payloads are adapted here so the
	// ext host sees vanilla `$` method signatures.
	// =====================================================================

	"$fileWatcher:event": {
		Kind: "Notification",

		Proxy: "$onFileEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Events = FileWatcherEventsOf(Payload);

			const FileSystemEvents = ProxyOf(
				State,
				"ExtHostFileSystemEventService",
			);

			await FileSystemEvents.$onFileEvent(Events);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	"$acceptDiagnosticsChanged": {
		Kind: "Notification",

		Proxy: "$acceptMarkersChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Markers = DiagnosticsMarkerDataOf(Payload);

			if (Markers.length === 0) return undefined;

			const Diagnostics = ProxyOf(State, "ExtHostDiagnostics");

			await Diagnostics.$acceptMarkersChange(Markers);

			return undefined;
		},

		Shape: "ExtHostDiagnostics",
	},

	// =====================================================================
	// Wave 3 diagnostics: vanilla `$acceptMarkersChange` alias.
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

	"$acceptMarkersChange": {
		Kind: "Notification",

		Proxy: "$acceptMarkersChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Markers = DiagnosticsMarkerDataOf(Payload);

			if (Markers.length === 0) return undefined;

			const Diagnostics = ProxyOf(State, "ExtHostDiagnostics");

			await Diagnostics.$acceptMarkersChange(Markers);

			return undefined;
		},

		Shape: "ExtHostDiagnostics",
	},

	"$acceptVisibleEditorsChanged": {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Uris = VisibleEditorUrisOf(Payload);

			await SyncVisibleEditors(State, Uris);

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	"$acceptTabsChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorTabModel",

		Run: async (Payload: any, State: ReverseState) => {
			const TabGroups = TabGroupsOf(Payload);

			if (TabGroups.length === 0) return undefined;

			const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

			await EditorTabs.$acceptEditorTabModel(TabGroups);

			return undefined;
		},

		Shape: "ExtHostEditorTabs",
	},

	"$acceptVisibleRangesChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,
				"$acceptVisibleRangesChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,
				Uri,
				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				visibleRanges: RangeDtosOf(
					Record?.visibleRanges ?? Record?.ranges,
				),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"$acceptTextEditorOptionsChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,
				"$acceptTextEditorOptionsChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,
				Uri,
				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				options: EditorOptionsDtoOf(Record?.options ?? Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"$acceptTextEditorDiffInformationChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorDiffInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const ModifiedUri = NormalizeUri(
				Record?.modifiedUri ?? Record?.modified ?? Record?.uri,
			);

			if (!ModifiedUri || typeof ModifiedUri.scheme !== "string") {
				return undefined;
			}

			const EditorId = await EnsureEditorForUri(State, ModifiedUri);

			if (EditorId === undefined) return undefined;

			const OriginalRaw = Record?.originalUri ?? Record?.original;

			const OriginalUri =
				OriginalRaw === undefined || OriginalRaw === null
					? undefined
					: NormalizeUri(OriginalRaw);

			const Changes = Array.isArray(Record?.changes)
				? Record.changes
				: [];

			const DiffInformation =
				!OriginalUri || typeof OriginalUri.scheme !== "string"
					? undefined
					: [
							{
								changes: Changes.map(DiffLineChangeOf),

								documentVersion:
									typeof Record?.documentVersion === "number"
										? Record.documentVersion
										: 0,

								modified: ModifiedUri,

								original: OriginalUri,
							},
						];

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorDiffInformation(
				EditorId,

				DiffInformation,
			);

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"$acceptTextEditorViewColumnChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorPositionData",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,
				"$acceptTextEditorViewColumnChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,
				Uri,
				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPositionData({
				[EditorId]: EditorPositionOf(Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"window.didChangeTextEditorSelection": {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,
				"window.didChangeTextEditorSelection",
			);

			const EditorId = await EnsureEditorForUri(
				State,
				Uri,
				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				selections: {
					selections: SelectionDtosOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			if (typeof Record?.viewColumn === "number") {
				await Editors.$acceptEditorPositionData({
					[EditorId]: EditorPositionOf(Record),
				});
			}

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"window.didChangeActiveTextEditor": {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = NormalizeUri(Record?.uri ?? Record?.resource);

			const DocumentsAndEditors = ProxyOf(
				State,
				"ExtHostDocumentsAndEditors",
			);

			if (!Uri || typeof Uri.scheme !== "string") {
				await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
					newActiveEditor: null,
				});

				return undefined;
			}

			const EditorId = await EnsureEditorForUri(
				State,
				Uri,
				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				newActiveEditor: EditorId,
			});

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				selections: {
					selections: SelectionDtosOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	"ExtHostDebug$sendDAMessage": {
		Kind: "Notification",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,
				"ExtHostDebug$sendDAMessage",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	// =====================================================================
	// Vanilla ExtHostDebugService notification names (wave 3 debug flow).
	// The workbench-originated `ExtHostDebugService$*` names are primary;
	// Mountain's legacy `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	"ExtHostDebugService$acceptDebugSessionStarted": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionStarted",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionStarted(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$acceptDebugSessionTerminated": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionTerminated",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionTerminated(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$sendDAMessage": {
		Kind: "Notification",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebugService$sendDAMessage",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$acceptStackFrameFocus": {
		Kind: "Notification",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDtoOf(
				Payload,

				"ExtHostDebugService$acceptStackFrameFocus",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptStackFrameFocus(Focus);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	// =====================================================================
	// Vanilla workbench file-event route (wave3-filewatcher): accepts the
	// ext-host `$onFileEvent` method name directly. Mountain's legacy
	// `$fileWatcher:event` route remains the alias for the same normalizer.
	// =====================================================================

	"$onFileEvent": {
		Kind: "Notification",

		Proxy: "$onFileEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Events = FileWatcherEventsOf(Payload, "$onFileEvent");

			const FileSystemEvents = ProxyOf(
				State,
				"ExtHostFileSystemEventService",
			);

			await FileSystemEvents.$onFileEvent(Events);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	...TerminalNotifications(),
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

/** Reads an optional semantic-token previous result id (number or DTO field). */
function SemanticTokensPreviousResultOf(Value: any): number {

	if (typeof Value === "number" && Number.isFinite(Value)) return Value;

	if (
		typeof Value === "string" &&
		Value.length > 0 &&
		Number.isFinite(Number(Value))
	) {
		return Number(Value);
	}

	if (Value && typeof Value === "object") {
		for (const Key of ["previousResultId", "resultId", "id"]) {
			const Raw = Value[Key];

			if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

			if (
				typeof Raw === "string" &&
				Raw.length > 0 &&
				Number.isFinite(Number(Raw))
			) {
				return Number(Raw);
			}
		}
	}

	return 0;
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

	"$prepareCallHierarchy": {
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

	"$prepareTypeHierarchy": {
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

			return [
				Handle,

				Resource,

				SemanticTokensPreviousResultOf(Args[2]),

				CancellationTokenStub,
			];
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

				Args[3],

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

	// ---- Sky workbench UI: decorations, URI dispatch, testing, quick input ----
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
				const RawExtension =
					(typeof Payload === "object"
						? (Payload?.extensionId ??
							Payload?.extension ??
							Payload?.authority)
						: undefined) ??
					Uri.authority ??
					"";

				const ExtensionId = String(
					RawExtension?.value ??
						RawExtension?.Value ??
						RawExtension,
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

			// The ext-host method resolves only when the run's cancellation
			// token fires; the reverse bridge has no cancellation channel, so
			// start it and answer immediately instead of holding the request
			// until Mountain's 30 s timeout.
			void Promise.resolve(
				Testing.$startContinuousRun(
					TestRequestsOf(Payload),

					CancellationTokenStub,
				),
			).catch(() => {});

			return undefined;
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

	"$getChildren": {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$getChildren";

			const ViewIdRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.viewID ??
					Payload?.view_identifier);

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

			const RawHandles = Array.isArray(Payload)
				? Payload[1]
				: (Payload?.treeItemHandles ??
					Payload?.handles ??
					Payload?.treeItemHandle ??
					Payload?.elementHandle);

			let Handles: string[] = [];

			if (Array.isArray(RawHandles)) {
				Handles = StringListOf(RawHandles) ?? [];
			} else if (
				(typeof RawHandles === "string" ||
					typeof RawHandles === "number") &&
				String(RawHandles).length > 0
			) {
				Handles = [String(RawHandles)];
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				String(ViewIdRaw),

				Handles.length > 0 ? Handles : undefined,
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

	// =====================================================================
	// Remote file-system provider bridge follow-ups (remote-fs-bridge):
	// fs.watch/unwatch/open/close/read/write and fs.acceptProviderInfos ->
	// ExtHostFileSystem / ExtHostFileSystemInfo.
	// =====================================================================

	"fs.watch": {
		Kind: "Request",

		Proxy: "$watch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.watch";

			const Handle = FsHandleOf(Payload, Method);

			const Session = FsSessionOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$watch(
				Handle,

				Session,

				Resource,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.unwatch": {
		Kind: "Request",

		Proxy: "$unwatch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.unwatch";

			const Handle = FsHandleOf(Payload, Method);

			const Session = FsSessionOf(Payload, Method);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$unwatch(Handle, Session);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.open": {
		Kind: "Request",

		Proxy: "$open",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.open";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$open(Handle, Resource, Options);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.close": {
		Kind: "Request",

		Proxy: "$close",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.close";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$close(Handle, Fd);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.read": {
		Kind: "Request",

		Proxy: "$read",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.read";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const Position = FsNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Length = FsNumberFieldOf(
				Payload,

				["length", "size", "count"],

				Method,

				true,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			const Result = await FileSystem.$read(
				Handle,

				Fd,

				Position,

				Length,
			);

			return EncodeBufferReply(Result);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.write": {
		Kind: "Request",

		Proxy: "$write",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.write";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const Position = FsNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Record = FsRecordOf(Payload);

			const RawData =
				Record.data ?? Record.content ?? Record.buffer;

			const Bytes = DecodeBase64Bytes(RawData, Method);

			const Data = await WrapVSBuffer(Bytes);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$write(Handle, Fd, Position, Data);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.acceptProviderInfos": {
		Kind: "Request",

		Proxy: "$acceptProviderInfos",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.acceptProviderInfos";

			const Record = FsRecordOf(Payload);

			const Uri = RequiredUriOf(
				Record.uri ?? Record.resource ?? Record,

				Method,
			);

			const Capabilities = Object.prototype.hasOwnProperty.call(
				Record,
				"capabilities",
			)
				? Record.capabilities
				: null;

			const FileSystemInfo = ProxyOf(
				State,
				"ExtHostFileSystemInfo",
			);

			return FileSystemInfo.$acceptProviderInfos(
				Uri,

				Capabilities,
			);
		},

		Shape: "ExtHostFileSystemInfo",
	},

	// =====================================================================
	// Legacy Mountain request shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): test runs, debug adapter session/DAP frames,
	// tree item resolution and restored webview panels.
	// =====================================================================

	"ExtHostTesting$runTests": {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) =>
			RunControllerTestsOf(
				State,
				Payload,
				"ExtHostTesting$runTests",
			),

		Shape: "ExtHostTesting",
	},

	"ExtHostTesting$runControllerTests": {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) =>
			RunControllerTestsOf(
				State,
				Payload,
				"ExtHostTesting$runControllerTests",
			),

		Shape: "ExtHostTesting",
	},

	"ExtHostDebug$startDASession": {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$startDASession";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				HandleRaw = Payload[0];

				SessionRaw = Payload[1];
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.debugAdapterHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDtoOf(SessionRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$startDASession(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$stopDASession": {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$stopDASession";

			const HandleRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.debugAdapterHandle ??
					Payload?.handle ??
					Payload);

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$sendDAPRequest": {
		Kind: "Request",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebug$sendDAPRequest",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostTreeView$getTreeItem": {
		Kind: "Request",

		Proxy: "$resolve",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostTreeView$getTreeItem";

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

			const Handle = TreeItemHandleOf(Payload);

			if (!Handle) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$resolve(
				String(ViewIdRaw),

				Handle,

				CancellationTokenStub,
			);

			return TreeItemOf(Result);
		},

		Shape: "ExtHostTreeViews",
	},

	"ExtHostWebviewPanels$deserializeWebviewPanel": {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, ViewType } =
				DeserializeWebviewPanelOf(
					Payload,

					"ExtHostWebviewPanels$deserializeWebviewPanel",
				);

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			return Panels.$deserializeWebviewPanel(
				Handle,

				ViewType,

				InitData,

				Position,
			);
		},

		Shape: "ExtHostWebviewPanels",
	},

	// Vanilla workbench-originated alias for the Mountain legacy route above.
	"ExtHostDocumentContentProviders$provideTextDocumentContent": {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: (Payload: any, State: ReverseState) =>
			ReverseRequests["$provideTextDocumentContent"].Run(Payload, State),

		Shape: "ExtHostDocumentContentProviders",
	},

	// =====================================================================
	// Vanilla ExtHostDebugService request names (wave 3 debug flow).
	// `ExtHostDebugService$*` are the vanilla proxy names; Mountain's legacy
	// `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	"ExtHostDebugService$resolveDebugConfiguration": {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebugService$resolveDebugConfiguration";

			const { Handle, FolderUri, Configuration } =
				DebugResolveArgumentsOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfiguration(
				Handle,

				FolderUri,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables":
		{
			Kind: "Request",

			Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables";

				const { Handle, FolderUri, Configuration } =
					DebugResolveArgumentsOf(Payload, Method);

				const Debug = ProxyOf(State, "ExtHostDebugService");

				return Debug.$resolveDebugConfigurationWithSubstitutedVariables(
					Handle,

					FolderUri,

					Configuration,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostDebugService",
		},

	"ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables": {
		Kind: "Request",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables";

			const { Handle, FolderUri, Configuration } =
				DebugResolveArgumentsOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfigurationWithSubstitutedVariables(
				Handle,

				FolderUri,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$provideDebugConfigurations": {
		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebugService$provideDebugConfigurations";

			const { Handle, FolderUri } = DebugConfigurationsArgumentsOf(
				Payload,
				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugConfigurations(
				Handle,

				FolderUri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$provideDebugConfigurations": {
		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$provideDebugConfigurations";

			const { Handle, FolderUri } = DebugConfigurationsArgumentsOf(
				Payload,
				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugConfigurations(
				Handle,

				FolderUri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$provideDebugAdapter": {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$provideDebugAdapter";

			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,
				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugAdapter(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$startDASession": {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$startDASession";

			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,
				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$startDASession(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$stopDASession": {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$stopDASession";

			const Handle = DebugStopHandleOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$sendDAMessage": {
		Kind: "Request",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebugService$sendDAMessage",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$substituteVariables": {
		Kind: "Request",

		Proxy: "$substituteVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$substituteVariables";

			const { FolderUri, Configuration } =
				DebugSubstituteArgumentsOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$substituteVariables(FolderUri, Configuration);
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$substituteVariables": {
		Kind: "Request",

		Proxy: "$substituteVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$substituteVariables";

			const { FolderUri, Configuration } =
				DebugSubstituteArgumentsOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$substituteVariables(FolderUri, Configuration);
		},

		Shape: "ExtHostDebugService",
	},

	...LanguageFeatureRequests(),

	...TerminalRequests(),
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

// =========================================================================
// Legacy mapping helpers (reverse-legacy-mapping).
// =========================================================================

/** Per-dispatcher synthetic ext-host editor mirror. */
interface ReverseEditorMirror {

	/** Document key -> synthetic ext-host editor id. */
	readonly Editors: Map<string, string>;

	/** Synthetic ext-host editor id -> document key. */
	readonly EditorUris: Map<string, string>;

	/** Editor ids currently announced as visible. */
	readonly Visible: Set<string>;

	/** Next synthetic editor id counter. */
	NextEditorId: number;
}

const EditorMirrors = new WeakMap<ReverseState, ReverseEditorMirror>();

/** Returns (creating on first use) the synthetic editor mirror for `State`. */
function EditorMirrorOf(State: ReverseState): ReverseEditorMirror {

	let Mirror = EditorMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			EditorUris: new Map<string, string>(),

			Editors: new Map<string, string>(),

			// Start high so a synthetic id cannot collide with ext-host editor
			// ids that survived a reconnect.
			NextEditorId:
				1_000_000 + Math.floor(Math.random() * 1_000_000),

			Visible: new Set<string>(),
		};

		EditorMirrors.set(State, Mirror);
	}

	return Mirror;
}

/** Unwraps Mountain's positional or object editor-event payload. */
function EditorEventRecordOf(Payload: any): any {

	if (Array.isArray(Payload)) {
		return Payload[0] && typeof Payload[0] === "object"
			? Payload[0]
			: {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
}

/** Extracts and normalizes the URI of an editor event. */
function EditorEventUriOf(Record: any, Method: string): any {

	const Raw = Record?.uri ?? Record?.resource ?? Record?.uriComponents;

	const Uri = NormalizeUri(Raw);

	if (
		!Uri ||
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

/** Converts Mountain's 1-based `viewColumn` into a 0-based editor position. */
function EditorPositionOf(Record: any): number {

	const Raw =
		Record?.viewColumn ?? Record?.position ?? Record?.editorPosition;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw >= 1 ? Math.floor(Raw) - 1 : 0;
	}

	return 0;
}

/** Converts Mountain's selection list into vanilla `Selection` DTOs. */
function SelectionDtosOf(Value: any): any[] {

	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	const Out = List.map((Each: any) => {
		if (!Each || typeof Each !== "object") return undefined;

		if (
			typeof Each.selectionStartLineNumber === "number" &&
			typeof Each.selectionStartColumn === "number" &&
			typeof Each.positionLineNumber === "number" &&
			typeof Each.positionColumn === "number"
		) {
			return {
				positionColumn: Each.positionColumn,

				positionLineNumber: Each.positionLineNumber,

				selectionStartColumn: Each.selectionStartColumn,

				selectionStartLineNumber: Each.selectionStartLineNumber,
			};
		}

		if (
			Each.anchor &&
			Each.active &&
			typeof Each.anchor.line === "number" &&
			typeof Each.anchor.character === "number" &&
			typeof Each.active.line === "number" &&
			typeof Each.active.character === "number"
		) {
			return {
				positionColumn: Each.active.character + 1,

				positionLineNumber: Each.active.line + 1,

				selectionStartColumn: Each.anchor.character + 1,

				selectionStartLineNumber: Each.anchor.line + 1,
			};
		}

		if (
			Each.start &&
			Each.end &&
			typeof Each.start.line === "number" &&
			typeof Each.start.character === "number" &&
			typeof Each.end.line === "number" &&
			typeof Each.end.character === "number"
		) {
			return {
				positionColumn: Each.end.character + 1,

				positionLineNumber: Each.end.line + 1,

				selectionStartColumn: Each.start.character + 1,

				selectionStartLineNumber: Each.start.line + 1,
			};
		}

		return undefined;
	}).filter(Boolean);

	if (Out.length === 0) {
		return [
			{
				positionColumn: 1,

				positionLineNumber: 1,

				selectionStartColumn: 1,

				selectionStartLineNumber: 1,
			},
		];
	}

	return Out;
}

/** Converts Mountain's visible-range list into vanilla `Range` DTOs. */
function RangeDtosOf(Value: any): any[] {

	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	return List.map((Each: any) => {
		if (!Each || typeof Each !== "object") return undefined;

		if (
			typeof Each.startLineNumber === "number" &&
			typeof Each.startColumn === "number" &&
			typeof Each.endLineNumber === "number" &&
			typeof Each.endColumn === "number"
		) {
			return {
				endColumn: Each.endColumn,

				endLineNumber: Each.endLineNumber,

				startColumn: Each.startColumn,

				startLineNumber: Each.startLineNumber,
			};
		}

		if (
			Each.start &&
			Each.end &&
			typeof Each.start.line === "number" &&
			typeof Each.start.character === "number" &&
			typeof Each.end.line === "number" &&
			typeof Each.end.character === "number"
		) {
			return {
				endColumn: Each.end.character + 1,

				endLineNumber: Each.end.line + 1,

				startColumn: Each.start.character + 1,

				startLineNumber: Each.start.line + 1,
			};
		}

		return undefined;
	}).filter(Boolean);
}

/** Builds a complete vanilla `TextEditorOptions` DTO from Mountain's options. */
function EditorOptionsDtoOf(Value: any): any {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)
			? Value
			: {};

	const TabSize =
		typeof Raw.tabSize === "number" &&
		Number.isFinite(Raw.tabSize) &&
		Raw.tabSize > 0
			? Math.floor(Raw.tabSize)
			: 4;

	const IndentRaw = Raw.indentSize ?? Raw.originalIndentSize ?? TabSize;

	const IndentSize =
		typeof IndentRaw === "number" &&
		Number.isFinite(IndentRaw) &&
		IndentRaw > 0
			? Math.floor(IndentRaw)
			: TabSize;

	return {
		cursorStyle:
			typeof Raw.cursorStyle === "number" ? Raw.cursorStyle : 1,

		indentSize: IndentSize,

		insertSpaces:
			typeof Raw.insertSpaces === "boolean" ? Raw.insertSpaces : true,

		lineNumbers:
			typeof Raw.lineNumbers === "number" ? Raw.lineNumbers : 1,

		originalIndentSize: IndentSize,

		tabSize: TabSize,
	};
}

/** Converts one Monaco `ILineChange` into a vanilla exclusive range tuple. */
function DiffLineChangeOf(Change: any): number[] {

	const OriginalStart =
		typeof Change?.originalStartLineNumber === "number"
			? Change.originalStartLineNumber
			: 0;

	const ModifiedStart =
		typeof Change?.modifiedStartLineNumber === "number"
			? Change.modifiedStartLineNumber
			: 0;

	const OriginalEnd =
		typeof Change?.originalEndLineNumberExclusive === "number"
			? Change.originalEndLineNumberExclusive
			: typeof Change?.originalEndLineNumber === "number" &&
				  Change.originalEndLineNumber > 0 &&
				  Change.originalEndLineNumber >= OriginalStart
				? Change.originalEndLineNumber + 1
				: OriginalStart;

	const ModifiedEnd =
		typeof Change?.modifiedEndLineNumberExclusive === "number"
			? Change.modifiedEndLineNumberExclusive
			: typeof Change?.modifiedEndLineNumber === "number" &&
				  Change.modifiedEndLineNumber > 0 &&
				  Change.modifiedEndLineNumber >= ModifiedStart
				? Change.modifiedEndLineNumber + 1
				: ModifiedStart;

	return [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd];
}

/** Builds the vanilla `addedEditors` DTO for one synthetic editor id. */
function EditorDtoOf(Id: string, Uri: any, Position: number): any {

	return {
		documentUri: Uri,

		editorPosition: Position,

		id: Id,

		options: EditorOptionsDtoOf({}),

		selections: SelectionDtosOf([]),

		visibleRanges: RangeDtosOf([]),
	};
}

/**
 * Returns the synthetic ext-host editor id for `Uri`, adding the editor when
 * the document is mirrored and no editor exists yet.
 */
async function EnsureEditorForUri(
	State: ReverseState,
	Uri: any,
	Position?: number,
): Promise<string | undefined> {

	const Key = DocumentKeyOf(Uri);

	if (!State.Documents.has(Key)) return undefined;

	const Mirror = EditorMirrorOf(State);

	let Id = Mirror.Editors.get(Key);

	if (Id !== undefined) return Id;

	Id = `land-editor-${Mirror.NextEditorId++}`;

	Mirror.Editors.set(Key, Id);

	Mirror.EditorUris.set(Id, Key);

	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
		addedEditors: [EditorDtoOf(Id, Uri, Position ?? 0)],
	});

	return Id;
}

/** Extracts the visible URI list from a `$acceptVisibleEditorsChanged` payload. */
function VisibleEditorUrisOf(Payload: any): any[] {

	if (Array.isArray(Payload)) return Payload;

	const Record =
		Payload && typeof Payload === "object" ? Payload : {};

	if (Array.isArray(Record.uris)) return Record.uris;

	if (Array.isArray(Record.Uris)) return Record.Uris;

	return [];
}

/** Reconciles the ext-host visible-editor set with Mountain's URI snapshot. */
async function SyncVisibleEditors(
	State: ReverseState,
	Uris: any[],
): Promise<void> {

	const Mirror = EditorMirrorOf(State);

	const NextIds = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of Uris) {
		const Uri = NormalizeUri(Raw);

		if (!Uri || typeof Uri.scheme !== "string") continue;

		const Key = DocumentKeyOf(Uri);

		if (!State.Documents.has(Key)) continue;

		let Id = Mirror.Editors.get(Key);

		if (Id === undefined) {
			Id = `land-editor-${Mirror.NextEditorId++}`;

			Mirror.Editors.set(Key, Id);

			Mirror.EditorUris.set(Id, Key);

			AddedEditors.push(EditorDtoOf(Id, Uri, 0));
		}

		NextIds.add(Id);
	}

	const RemovedEditors: string[] = [];

	for (const Id of [...Mirror.Visible]) {
		if (NextIds.has(Id)) continue;

		RemovedEditors.push(Id);

		const Key = Mirror.EditorUris.get(Id);

		if (Key !== undefined) {
			Mirror.Editors.delete(Key);

			Mirror.EditorUris.delete(Id);
		}
	}

	Mirror.Visible.clear();

	for (const Id of NextIds) Mirror.Visible.add(Id);

	if (AddedEditors.length === 0 && RemovedEditors.length === 0) return;

	const Delta: any = {};

	if (AddedEditors.length > 0) Delta.addedEditors = AddedEditors;

	if (RemovedEditors.length > 0) Delta.removedEditors = RemovedEditors;

	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta(Delta);
}

/** Builds vanilla `ITabGroup` DTOs from Mountain's `{ groups }` snapshot. */
function TabGroupsOf(Payload: any): any[] {

	const Record = Array.isArray(Payload) ? { groups: Payload } : Payload;

	const Groups =
		Record && Array.isArray(Record.groups) ? Record.groups : [];

	const Out = Groups.map((Group: any, Index: number) => {
		const GroupId = String(Group?.id ?? Group?.groupId ?? Index);

		const Tabs = (Array.isArray(Group?.tabs) ? Group.tabs : []).map(
			(Tab: any, TabIndex: number) => {
				const Uri = NormalizeUri(Tab?.uri ?? Tab?.resource);

				const HasUri =
					Uri &&
					typeof Uri.scheme === "string" &&
					typeof Uri.path === "string";

				return {
					id: String(Tab?.id ?? `${GroupId}:${TabIndex}`),

					input: HasUri ? { kind: 1, uri: Uri } : { kind: 0 },

					isActive: Tab?.isActive === true,

					isDirty: Tab?.isDirty === true,

					isPinned: Tab?.isPinned === true,

					isPreview: Tab?.isPreview === true,

					label: typeof Tab?.label === "string" ? Tab.label : "",
				};
			},
		);

		const ViewColumnRaw = Group?.viewColumn;

		return {
			groupId: GroupId,

			isActive: Group?.isActive === true,

			tabs: Tabs,

			viewColumn:
				typeof ViewColumnRaw === "number" &&
				Number.isFinite(ViewColumnRaw) &&
				ViewColumnRaw >= 1
					? Math.floor(ViewColumnRaw) - 1
					: Index,
		};
	});

	if (Out.length > 0 && !Out.some((Group: any) => Group.isActive)) {
		Out[0].isActive = true;
	}

	return Out;
}

/** Normalizes one raw file-event URI (string or component record). */
function FileEventUriOf(Raw: any, Method: string): any {
	let Uri: any;

	if (typeof Raw === "string" && Raw.length > 0) {
		const IsUrl = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(Raw);

		Uri = NormalizeUri(IsUrl ? Raw : pathToFileURL(Raw).href);
	} else {
		Uri = NormalizeUri(Raw);
	}

	if (
		!Uri ||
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

/** Parses the numeric session from an `fs-event-<session>` handle. */
function FileEventSessionOfHandle(
	Handle: any,
	Method: string,
): number | undefined {
	if (typeof Handle !== "string" || Handle.length === 0) {
		return undefined;
	}

	if (!Handle.startsWith("fs-event-")) {
		return undefined;
	}

	const SessionText = Handle.slice("fs-event-".length);

	const Session = Number(SessionText);

	if (SessionText.length === 0 || !Number.isFinite(Session)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEventHandle:${Method}`,
		);
	}

	return Session;
}

/** Builds vanilla `$onFileEvent` arguments from Mountain's watcher event. */
function FileWatcherEventsOf(
	Payload: any,
	Method: string = "$fileWatcher:event",
): any {
	const Record = Array.isArray(Payload) ? Payload[0] : Payload;

	if (!Record || typeof Record !== "object") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEvent:${Method}`,
		);
	}

	const Events: any = { changed: [], created: [], deleted: [] };

	// Session matching: vanilla `$onFileEvent` carries `session` as a number;
	// Mountain's legacy payload derives it from the `fs-event-<session>`
	// handle. Invalid explicit sessions and malformed `fs-event-` handles are
	// explicit errors rather than a silent broadcast.
	const HasSession =
		Object.prototype.hasOwnProperty.call(Record, "session") &&
		Record.session !== undefined &&
		Record.session !== null;

	if (HasSession) {
		const Session =
			typeof Record.session === "number"
				? Record.session
				: typeof Record.session === "string" &&
					  Record.session.trim().length > 0
					? Number(Record.session)
					: NaN;

		if (!Number.isFinite(Session)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEventSession:${Method}`,
			);
		}

		Events.session = Session;
	} else {
		const Handle = Record.handle;

		if (
			Handle !== undefined &&
			Handle !== null &&
			typeof Handle !== "string" &&
			typeof Handle !== "number"
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEventHandle:${Method}`,
			);
		}

		const Session = FileEventSessionOfHandle(Handle, Method);

		if (Session !== undefined) {
			Events.session = Session;
		}
	}

	// Vanilla / Mountain-current shape: per-kind URI arrays. Legacy
	// `{ handle, kind, path }` remains accepted when no array carries an
	// entry.
	let HasArrayEntries = false;

	let HasArrays = false;

	for (const Kind of ["created", "changed", "deleted"] as const) {
		const Raw = Record[Kind];

		if (Array.isArray(Raw)) {
			HasArrays = true;

			for (const Entry of Raw) {
				Events[Kind].push(FileEventUriOf(Entry, Method));
			}

			if (Events[Kind].length > 0) {
				HasArrayEntries = true;
			}
		} else if (Raw !== undefined && Raw !== null) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEvent:${Method}`,
			);
		}
	}

	if (HasArrayEntries || (HasArrays && Record.kind === undefined)) {
		return Events;
	}

	const Kind =
		typeof Record.kind === "string" ? Record.kind.toLowerCase() : "";

	const PathRaw = Record.path ?? Record.uri ?? Record.resource;

	if (
		Kind !== "create" &&
		Kind !== "created" &&
		Kind !== "add" &&
		Kind !== "added" &&
		Kind !== "delete" &&
		Kind !== "deleted" &&
		Kind !== "remove" &&
		Kind !== "removed" &&
		Kind !== "change" &&
		Kind !== "changed" &&
		Kind !== "modify" &&
		Kind !== "modified" &&
		Kind !== "update" &&
		Kind !== "updated"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEventKind:${Method}`,
		);
	}

	const Uri = FileEventUriOf(PathRaw, Method);

	if (
		Kind === "create" ||
		Kind === "created" ||
		Kind === "add" ||
		Kind === "added"
	) {
		Events.created.push(Uri);
	} else if (
		Kind === "delete" ||
		Kind === "deleted" ||
		Kind === "remove" ||
		Kind === "removed"
	) {
		Events.deleted.push(Uri);
	} else {
		Events.changed.push(Uri);
	}

	return Events;
}

/** Sanitizes one Mountain marker DTO into the vanilla `IMarkerData` fields. */
function MarkerDtoOf(Marker: any): any {

	if (!Marker || typeof Marker !== "object" || Array.isArray(Marker)) {
		return undefined;
	}

	const NumberOr = (Value: any, Fallback: number): number =>
		typeof Value === "number" && Number.isFinite(Value)
			? Value
			: Fallback;

	const Message = typeof Marker.message === "string" ? Marker.message : "";

	if (Message.length === 0) {
		// Vanilla `Diagnostic.to` constructs `new types.Diagnostic(range,
		// message)` and throws on an empty message; skip the malformed marker
		// instead of breaking the whole `$acceptMarkersChange` batch.
		return undefined;
	}

	const Out: any = {
		endColumn: NumberOr(Marker.endColumn, 1),

		endLineNumber: NumberOr(Marker.endLineNumber, 1),

		message: Message,

		severity: NumberOr(Marker.severity, 8),

		startColumn: NumberOr(Marker.startColumn, 1),

		startLineNumber: NumberOr(Marker.startLineNumber, 1),
	};

	if (typeof Marker.source === "string") Out.source = Marker.source;

	if (typeof Marker.code === "string" || typeof Marker.code === "number") {
		Out.code = String(Marker.code);
	} else if (
		Marker.code !== undefined &&
		Marker.code !== null &&
		typeof Marker.code === "object"
	) {
		Out.code = Marker.code;
	}

	if (Array.isArray(Marker.tags)) {
		Out.tags = Marker.tags.filter(
			(Tag: any) => typeof Tag === "number" && Number.isFinite(Tag),
		);
	}

	if (Array.isArray(Marker.relatedInformation)) {
		const Related = Marker.relatedInformation
			.map((Info: any) => {
				if (!Info || typeof Info !== "object") return undefined;

				const Resource = NormalizeUri(Info.resource);

				const Entry: any = {
					endColumn: NumberOr(Info.endColumn, 1),

					endLineNumber: NumberOr(Info.endLineNumber, 1),

					message:
						typeof Info.message === "string" ? Info.message : "",

					startColumn: NumberOr(Info.startColumn, 1),

					startLineNumber: NumberOr(Info.startLineNumber, 1),
				};

				if (Resource && typeof Resource === "object") {
					Entry.resource = Resource;
				}

				return Entry;
			})
			.filter(Boolean);

		if (Related.length > 0) Out.relatedInformation = Related;
	}

	if (
		typeof Marker.modelVersionId === "number" &&
		Number.isFinite(Marker.modelVersionId)
	) {
		Out.modelVersionId = Marker.modelVersionId;
	} else if (
		typeof Marker.modelVersionID === "number" &&
		Number.isFinite(Marker.modelVersionID)
	) {
		Out.modelVersionId = Marker.modelVersionID;
	}

	return Out;
}

/** Builds vanilla `$acceptMarkersChange` data from a diagnostics payload. */
function DiagnosticsMarkerDataOf(Payload: any): any[] {

	let Record: any;

	let RawEntries: any[] | undefined;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		const LooksLikeSinglePair =
			Payload.length === 2 &&
			(typeof First === "string" ||
				(First &&
					typeof First === "object" &&
					!Array.isArray(First) &&
					typeof First.scheme === "string")) &&
			(Array.isArray(Payload[1]) ||
				Payload[1] === null ||
				Payload[1] === undefined);

		const LooksLikeLegacyRecord =
			Payload.length === 1 &&
			First &&
			typeof First === "object" &&
			!Array.isArray(First) &&
			(First.entries !== undefined ||
				First.uris !== undefined ||
				First.Uris !== undefined ||
				First.changedURIs !== undefined ||
				First.data !== undefined ||
				First.markers !== undefined ||
				First.changes !== undefined);

		if (LooksLikeLegacyRecord) {
			Record = First;
		} else if (LooksLikeSinglePair) {
			RawEntries = [Payload];
		} else {
			RawEntries = Payload;
		}
	} else if (Payload && typeof Payload === "object") {
		Record = Payload;
	} else {
		return [];
	}

	if (Record) {
		RawEntries = Array.isArray(Record.entries)
			? Record.entries
			: Array.isArray(Record.data)
				? Record.data
				: Array.isArray(Record.markers)
					? Record.markers
					: Array.isArray(Record.changes)
						? Record.changes
						: Array.isArray(Record.changedURIs)
							? Record.changedURIs
							: undefined;
	}

	const Order: string[] = [];

	const ByUri = new Map<string, any>();

	const Push = (UriRaw: any, MarkersRaw: any) => {
		const Uri = NormalizeUri(UriRaw);

		if (
			!Uri ||
			typeof Uri.scheme !== "string" ||
			typeof Uri.path !== "string"
		) {
			return;
		}

		const Markers = (Array.isArray(MarkersRaw) ? MarkersRaw : [])
			.map(MarkerDtoOf)
			.filter(Boolean);

		const Key = DocumentKeyOf(Uri);

		if (!ByUri.has(Key)) Order.push(Key);

		// Last marker set for a URI wins; keep one pair per changed URI so
		// `onDidChangeDiagnostics` fires once per URI.
		ByUri.set(Key, [Uri, Markers]);
	};

	if (RawEntries) {
		for (const Entry of RawEntries) {
			let UriRaw: any;

			let MarkersRaw: any;

			if (Array.isArray(Entry)) {
				UriRaw = Entry[0];

				MarkersRaw = Entry[1];
			} else if (Entry && typeof Entry === "object") {
				UriRaw = Entry.uri ?? Entry.resource ?? Entry.uriComponents;

				MarkersRaw = Entry.markers ?? Entry.diagnostics;
			}

			Push(UriRaw, MarkersRaw);
		}
	}

	if (Order.length === 0 && Record) {
		const Uris = Array.isArray(Record.uris)
			? Record.uris
			: Array.isArray(Record.Uris)
				? Record.Uris
				: [];

		for (const Raw of Uris) {
			Push(Raw, []);
		}
	}

	return Order.map((Key) => ByUri.get(Key));
}

/** Extracts the numeric handle and DAP message from debug-frame payloads. */
function DebugAdapterMessageOf(
	Payload: any,
	Method: string,
): { Handle: number; Message: any } {

	let HandleRaw: any;

	let Message: any;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		if (
			First &&
			typeof First === "object" &&
			!Array.isArray(First) &&
			(First.request || First.message)
		) {
			HandleRaw =
				First.handle ??
				First.debugAdapterHandle ??
				Payload[1] ??
				Payload[2];

			Message = First.request ?? First.message;
		} else {
			HandleRaw = Payload[0];

			Message = Payload[1];
		}
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.debugAdapterHandle ?? Payload.handle;

		Message = Payload.request ?? Payload.message;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	return {
		Handle,

		Message:
			Message && typeof Message === "object" ? Message : {},
	};
}

/**
 * Extracts `[configProviderHandle, folderUri, configuration]` for the
 * configuration-provider reverse calls. Both the vanilla
 * `ExtHostDebugService.$resolveDebugConfiguration*` names and the legacy
 * `ExtHostDebug$*` aliases use this shape.
 */
function DebugResolveArgumentsOf(
	Payload: any,
	Method: string,
): { Handle: number; FolderUri: any; Configuration: any } {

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
		HandleRaw = Payload.configProviderHandle ?? Payload.handle;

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

	return { Configuration:Configuration ?? {}, FolderUri, Handle };
}

/**
 * Extracts `[handle, sessionDto]` for the debug adapter factory / session
 * reverse calls (`$provideDebugAdapter`, `$startDASession`).
 */
function DebugSessionArgumentsOf(
	Payload: any,
	Method: string,
): { Handle: number; Session: any } {

	let HandleRaw: any;

	let SessionRaw: any;

	if (Array.isArray(Payload)) {
		HandleRaw = Payload[0];

		SessionRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		HandleRaw =
			Payload.adapterFactoryHandle ??
			Payload.debugAdapterHandle ??
			Payload.handle;

		SessionRaw = Payload.sessionDto ?? Payload.session;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	const Session = DebugSessionDtoOf(SessionRaw, Method);

	return { Handle, Session };
}

/** Extracts the numeric adapter handle for `$stopDASession`. */
function DebugStopHandleOf(Payload: any, Method: string): number {

	const HandleRaw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.debugAdapterHandle ?? Payload?.handle ?? Payload);

	return DebugHandleOf(HandleRaw, Method);
}

/** Extracts `[folderUri, config]` for `$substituteVariables`. */
function DebugSubstituteArgumentsOf(
	Payload: any,
	Method: string,
): { FolderUri: any; Configuration: any } {

	let FolderRaw: any;

	let Configuration: any;

	if (Array.isArray(Payload)) {
		FolderRaw = Payload[0];

		Configuration = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		FolderRaw = Payload.folderUri ?? Payload.folder;

		Configuration = Payload.configuration ?? Payload.config;
	}

	const FolderUri =
		FolderRaw === undefined || FolderRaw === null
			? undefined
			: RequiredUriOf(FolderRaw, Method);

	return { Configuration:Configuration ?? {}, FolderUri };
}

/** Extracts `[handle, folderUri]` for `$provideDebugConfigurations`. */
function DebugConfigurationsArgumentsOf(
	Payload: any,
	Method: string,
): { Handle: number; FolderUri: any } {

	let HandleRaw: any;

	let FolderRaw: any;

	if (Array.isArray(Payload)) {
		HandleRaw = Payload[0];

		FolderRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.configProviderHandle ?? Payload.handle;

		FolderRaw = Payload.folderUri ?? Payload.folder;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	const FolderUri =
		FolderRaw === undefined || FolderRaw === null
			? undefined
			: RequiredUriOf(FolderRaw, Method);

	return { FolderUri, Handle };
}

/** Normalizes one test id value (string, number or `{ id }`). */
function TestIdValueOf(Each: any): string {

	if (typeof Each === "string") return Each;

	if (typeof Each === "number" && Number.isFinite(Each)) {
		return String(Each);
	}

	if (Each && typeof Each === "object" && typeof Each.id === "string") {
		return Each.id;
	}

	return String(Each ?? "");
}

/**
 * Runs one or more ext-host test controller requests and adapts the vanilla
 * `{ error }` envelopes into Mountain's `TestResult` records.
 */
async function RunControllerTestsOf(
	State: ReverseState,
	Payload: any,
	Method: string,
): Promise<any[]> {

	const Record =
		Payload && typeof Payload === "object" && !Array.isArray(Payload)
			? Payload
			: {};

	let Reqs: any[];

	if (Array.isArray(Payload)) {
		Reqs = Payload;
	} else if (Array.isArray(Record.reqs)) {
		Reqs = Record.reqs;
	} else if (Array.isArray(Record.requests)) {
		Reqs = Record.requests;
	} else {
		const Request =
			Record.TestRunRequest ??
			Record.testRunRequest ??
			Record.request ??
			Record;

		const ControllerRaw =
			Record.ControllerIdentifier ??
			Record.controllerIdentifier ??
			Record.ControllerID ??
			Record.controllerId ??
			Request?.controllerId ??
			Request?.controllerIdentifier;

		const ProfileRaw =
			Record.ProfileIdentifier ??
			Record.profileIdentifier ??
			Record.ProfileID ??
			Record.profileId ??
			Request?.profileId ??
			Request?.profileID ??
			Request?.profile;

		if (
			(typeof ControllerRaw !== "string" &&
				typeof ControllerRaw !== "number") ||
			String(ControllerRaw).length === 0
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingControllerId:${Method}`,
			);
		}

		if (
			(typeof ProfileRaw !== "string" &&
				typeof ProfileRaw !== "number") ||
			String(ProfileRaw).length === 0
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingProfileId:${Method}`,
			);
		}

		const Include = Array.isArray(Request?.include)
			? Request.include.map(TestIdValueOf)
			: [];

		const Exclude = Array.isArray(Request?.exclude)
			? Request.exclude.map(TestIdValueOf)
			: [];

		const RunIdRaw =
			Record.RunIdentifier ?? Record.runId ?? Request?.runId;

		Reqs = [
			{
				controllerId: String(ControllerRaw),

				excludeExtIds: Exclude,

				profileId: String(ProfileRaw),

				...(RunIdRaw !== undefined &&
				RunIdRaw !== null &&
				String(RunIdRaw).length > 0
					? { runId: String(RunIdRaw) }
					: {}),

				testIds:
					Include.length > 0
						? Include
						: [String(ControllerRaw)],
			},
		];
	}

	const Testing = ProxyOf(State, "ExtHostTesting");

	const Results = await Testing.$runControllerTests(
		Reqs,

		CancellationTokenStub,
	);

	const Out: any[] = [];

	if (Array.isArray(Results)) {
		for (const Result of Results) {
			if (
				Result &&
				typeof Result === "object" &&
				typeof Result.error === "string" &&
				Result.error.length > 0
			) {
				const ControllerId = String(Reqs[0]?.controllerId ?? "");

				Out.push({
					ErrorMessage: Result.error,

					FullName: ControllerId,

					Status: "Errored",

					TestIdentifier: ControllerId,
				});
			}
		}
	}

	return Out;
}

/** Generates a fresh webview panel handle for legacy restore payloads. */
function NewWebviewHandle(): string {

	const Crypto = (globalThis as any).crypto;

	if (Crypto && typeof Crypto.randomUUID === "function") {
		return Crypto.randomUUID();
	}

	return `land-webview-${Date.now()}-${Math.random()
		.toString(16)
		.slice(2)}`;
}

/** Normalizes a `deserializeWebviewPanel` payload into vanilla arguments. */
function DeserializeWebviewPanelOf(
	Payload: any,
	Method: string,
): {
	Handle: string | number;
	InitData: any;
	Position: number;
	ViewType: string;
} {

	let HandleRaw: any;

	let ViewTypeRaw: any;

	let InitDataRaw: any;

	let PositionRaw: any;

	if (Array.isArray(Payload)) {
		if (Payload.length >= 4) {
			HandleRaw = Payload[0];

			ViewTypeRaw = Payload[1];

			InitDataRaw = Payload[2];

			PositionRaw = Payload[3];
		} else if (Payload.length === 3) {
			if (Payload[1] === null || Payload[1] === undefined) {
				// Legacy `[viewType, null, state]`.
				ViewTypeRaw = Payload[0];

				InitDataRaw = { state: Payload[2] };
			} else if (typeof Payload[1] === "string") {
				// Vanilla `[handle, viewType, initData]`.
				HandleRaw = Payload[0];

				ViewTypeRaw = Payload[1];

				InitDataRaw = Payload[2];
			} else {
				ViewTypeRaw = Payload[0];

				InitDataRaw = { state: Payload[2] };
			}
		} else if (Payload.length === 2) {
			HandleRaw = Payload[0];

			ViewTypeRaw = Payload[1];
		} else if (Payload.length === 1) {
			return DeserializeWebviewPanelOf(Payload[0], Method);
		}
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.handle ?? Payload.webviewHandle;

		ViewTypeRaw = Payload.viewType;

		InitDataRaw =
			Payload.initData ??
			(Payload.state !== undefined
				? { state: Payload.state }
				: undefined);

		PositionRaw = Payload.position;
	}

	if (typeof ViewTypeRaw !== "string" || ViewTypeRaw.length === 0) {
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
		HandleRaw = NewWebviewHandle();
	}

	const Handle = HandleOf({ handle: HandleRaw }, Method);

	const InitData = WebviewInitDataOf(InitDataRaw);

	const Position =
		typeof PositionRaw === "number" &&
		Number.isFinite(PositionRaw) &&
		PositionRaw >= 0
			? PositionRaw
			: 0;

	return {
		Handle,

		InitData,

		Position,

		ViewType: ViewTypeRaw,
	};
}

// =========================================================================
// Wave 3: extension pseudoterminal input/lifecycle reverse flow.
// =========================================================================
//
// State machine for one extension-owned pseudoterminal:
//
//   PtyTerminalCreated -> Input -> Resize/Selection -> CwdRequest
//     -> Shutdown -> Closed
//
// Invariants enforced here:
// - `$acceptTerminalOpened` records the terminal id and `$acceptTerminalClosed`
//   / `$acceptTerminalProcessExit` retire it; every id-targeted route below
//   answers `Cocoon:Reverse:UnknownTerminalId:<method>` for ids that were never
//   opened or were already closed.
// - `$acceptProcessInput` forwards to `ExtHostTerminalService.$acceptProcessInput`
//   so the ext host reaches `Pseudoterminal.handleInput` through
//   `ExtHostPseudoterminal.input`.
// - `$acceptProcessShutdown` forwards to `$acceptProcessShutdown`, whose
//   `ExtHostPseudoterminal.shutdown` calls `Pseudoterminal.close`.
// - `$acceptDefaultProfile` stores and forwards both profiles before the
//   ext host creates a terminal, so `getDefaultShell`/`getDefaultShellArgs`
//   resolve the workbench's default profile.
// - `$acceptTerminalSelection` / `$acceptTerminalShellType` /
//   `$acceptTerminalInteraction` update the ext host terminal state.
// - No route is an empty ack: every mapped method awaits the ext host proxy
//   call and propagates its result or failure.
//
// Both payload shapes are accepted: Mountain's positional arrays (the shape
// `localPty:*`/Sky xterm callers produce, e.g. `[id, data]`, `[id, cols, rows]`)
// and the workbench's object records (`{ id, ... }`). The native PTY path
// (`localPty:input` -> `TerminalProvider::SendTextToTerminal`) stays separate
// from this extension-PTY path; no native PTY is merged into the ext host.

/** Lifecycle phase of one extension-owned pseudoterminal. */
type ReverseTerminalPhase =
	| "PtyTerminalCreated"
	| "Input"
	| "Resize"
	| "Selection"
	| "CwdRequest"
	| "Shutdown"
	| "Closed";

/** Per-dispatcher mirror of the terminal ids announced by the workbench. */
interface ReverseTerminalMirror {

	/** Live terminal ids keyed by their string form. */
	readonly Live: Map<string, string | number>;

	/** Lifecycle phase per terminal id (including closed ids). */
	readonly Phases: Map<string, ReverseTerminalPhase>;

	/** Ids announced as closed, kept so late input/selection errors explicitly. */
	readonly Closed: Set<string>;

	/** Last default profile accepted from the workbench. */
	DefaultProfile: any;

	/** Last automation default profile accepted from the workbench. */
	AutomationProfile: any;
}

/** Terminal mirrors per dispatcher state (one per ext-host connection). */
const TerminalMirrors = new WeakMap<ReverseState, ReverseTerminalMirror>();

/** Returns (creating on first use) the terminal mirror for `State`. */
function TerminalMirrorOf(State: ReverseState): ReverseTerminalMirror {

	let Mirror = TerminalMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			AutomationProfile: undefined,

			Closed: new Set<string>(),

			DefaultProfile: undefined,

			Live: new Map<string, string | number>(),

			Phases: new Map<string, ReverseTerminalPhase>(),
		};

		TerminalMirrors.set(State, Mirror);
	}

	return Mirror;
}

/** Stable map key for one terminal id. */
function TerminalKeyOf(Id: string | number): string {

	return String(Id);
}

/** Records a terminal announced by `$acceptTerminalOpened`. */
function NoteTerminalOpened(
	State: ReverseState,
	Id: string | number,
): void {

	const Mirror = TerminalMirrorOf(State);

	const Key = TerminalKeyOf(Id);

	Mirror.Closed.delete(Key);

	Mirror.Live.set(Key, Id);

	Mirror.Phases.set(Key, "PtyTerminalCreated");
}

/** Records a terminal closed by the workbench or by process exit. */
function NoteTerminalClosed(
	State: ReverseState,
	Id: string | number,
): void {

	const Mirror = TerminalMirrorOf(State);

	const Key = TerminalKeyOf(Id);

	Mirror.Live.delete(Key);

	Mirror.Phases.set(Key, "Closed");

	Mirror.Closed.add(Key);
}

/** Records the current lifecycle phase of one terminal. */
function NoteTerminalPhase(
	State: ReverseState,
	Id: string | number,
	Phase: ReverseTerminalPhase,
): void {

	TerminalMirrorOf(State).Phases.set(TerminalKeyOf(Id), Phase);
}

/** Extracts a terminal id and rejects ids never opened or already closed. */
function RequireLiveTerminal(
	State: ReverseState,
	Payload: any,
	Method: string,
): string | number {

	const Id = TerminalIdOf(Payload, Method);

	const Mirror = TerminalMirrorOf(State);

	if (!Mirror.Live.has(TerminalKeyOf(Id))) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnknownTerminalId:${Method}`,
		);
	}

	return Id;
}

/** Reads a terminal reverse argument from a positional array or object payload. */
function TerminalArgumentOf(
	Payload: any,
	Index: number,
	...Keys: string[]
): any {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) return Payload[Key];
		}
	}

	return undefined;
}

/** Extracts a finite numeric terminal argument (numeric strings coerced). */
function TerminalNumberOf(
	Value: any,
	Method: string,
	Field: string,
): number {

	const Parsed =
		typeof Value === "number"
			? Value
			: typeof Value === "string" && Value.trim().length > 0
				? Number(Value)
				: NaN;

	if (!Number.isFinite(Parsed)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:Missing${Field}:${Method}`,
		);
	}

	return Parsed;
}

/** Extracts a required string terminal argument (empty string is valid). */
function TerminalStringOf(
	Value: any,
	Method: string,
	Field: string,
): string {

	if (typeof Value === "string") return Value;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:Missing${Field}:${Method}`,
	);
}

/** `TerminalShellType` enum values from vanilla `extHostTypes`. */
const TerminalShellTypeValues: Record<string, number> = {
	bash: 2,

	cmd: 7,

	commandprompt: 7,

	csh: 4,

	fish: 3,

	gitbash: 8,

	julia: 11,

	ksh: 5,

	node: 13,

	nushell: 12,

	powershell: 9,

	python: 10,

	sh: 1,

	xonsh: 14,

	zsh: 6,
};

/** Normalizes a shell type name or enum value to `TerminalShellType`. */
function ShellTypeOf(Value: any): number | undefined {

	if (typeof Value === "number" && Number.isFinite(Value)) return Value;

	if (typeof Value === "string") {
		const Trimmed = Value.trim();

		if (/^\d+$/.test(Trimmed)) return Number(Trimmed);

		const Key = Trimmed.replace(/[\s_-]/g, "").toLowerCase();

		if (Key.length > 0 && TerminalShellTypeValues[Key] !== undefined) {
			return TerminalShellTypeValues[Key];
		}
	}

	return undefined;
}

/** Extracts the default and automation profiles from a payload. */
function DefaultProfilesOf(
	Payload: any,
	Method: string,
): { Profile: any; AutomationProfile: any } {

	let Profile: any;

	let AutomationProfile: any;

	if (Array.isArray(Payload)) {
		Profile = Payload[0];

		AutomationProfile = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		Profile =
			Payload.profile ??
			Payload.defaultProfile ??
			(Payload.path !== undefined ? Payload : undefined);

		AutomationProfile =
			Payload.automationProfile ?? Payload.automation;
	}

	if (!Profile || typeof Profile !== "object" || Array.isArray(Profile)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDefaultProfile:${Method}`,
		);
	}

	if (
		AutomationProfile !== undefined &&
		(AutomationProfile === null ||
			typeof AutomationProfile !== "object" ||
			Array.isArray(AutomationProfile))
	) {
		AutomationProfile = undefined;
	}

	return { AutomationProfile, Profile };
}

/** Extracts the `$acceptTerminalOpened` arguments from object or positional payloads. */
function TerminalOpenedOf(
	Payload: any,
	Method: string,
): {
	Id: string | number;
	ExtHostTerminalId: string | undefined;
	Name: string;
	LaunchConfig: any;
	Pid: any;
} {

	const Positional =
		Array.isArray(Payload) &&
		Payload.length >= 3 &&
		typeof Payload[2] === "string";

	if (Positional) {
		const Id = TerminalIdOf([Payload[0]], Method);

		const Name = Payload[2] as string;

		const Raw = Payload[3];

		const LaunchConfig =
			Raw && typeof Raw === "object" && !Array.isArray(Raw)
				? {
						...Raw,

						name:
							typeof Raw.name === "string" ? Raw.name : Name,
					}
				: { name: Name };

		const ExtHostTerminalIdRaw = Payload[1];

		return {
			ExtHostTerminalId:
				typeof ExtHostTerminalIdRaw === "string" &&
				ExtHostTerminalIdRaw.length > 0
					? ExtHostTerminalIdRaw
					: undefined,

			Id,

			LaunchConfig,

			Name,

			Pid: undefined,
		};
	}

	const Record = TerminalRecordOf(Payload);

	const Id = TerminalIdOf(Payload, Method);

	const Name =
		typeof Record?.name === "string"
			? Record.name
			: typeof Record?.title === "string"
				? Record.title
				: "";

	const ExtHostTerminalIdRaw =
		typeof Record === "object" && Record !== null
			? (Record.extHostTerminalId ?? Record.extHostId)
			: undefined;

	const LaunchConfig: any = { name: Name };

	if (Record && typeof Record === "object") {
		for (const Field of [
			"executable",
			"args",
			"cwd",
			"env",
			"hideFromUser",
			"titleTemplate",
		]) {
			if (Record[Field] !== undefined) {
				LaunchConfig[Field] = Record[Field];
			}
		}
	}

	return {
		ExtHostTerminalId:
			typeof ExtHostTerminalIdRaw === "string" &&
			ExtHostTerminalIdRaw.length > 0
				? ExtHostTerminalIdRaw
				: undefined,

		Id,

		LaunchConfig,

		Name,

		Pid: Record?.pid ?? Record?.processId,
	};
}

/** Builds the `ExtHost<Shape>$<method>` alias accepted alongside the wire name. */
function TerminalAliasOf(Shape: string, Method: string): string {

	const Stripped = Method.startsWith("$") ? Method.slice(1) : Method;

	return `${Shape}$${Stripped}`;
}

/**
 * Builds an alias route that delegates to an already-registered canonical
 * route at dispatch time (the canonical table is not initialized yet while
 * `TerminalNotifications()` builds the table).
 */
function TerminalAliasNotification(
	Canonical: string,
	Proxy: string,
): ReverseRoute {

	return {
		Kind: "Notification",

		Proxy,

		Run: (Payload: any, State: ReverseState) =>
			ReverseNotifications[Canonical].Run(Payload, State),

		Shape: "ExtHostTerminalService",
	};
}

/** Builds the terminal reverse notification routes (canonical and aliases). */
function TerminalNotifications(): Record<string, ReverseRoute> {

	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Shape: string,
		Method: string,
		Proxy: string,
		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => {
		const Route = CallRoute("Notification", Shape, Proxy, Build);

		Routes[Method] = Route;

		Routes[TerminalAliasOf(Shape, Method)] = Route;
	};

	const AddTerminal = (
		Method: string,
		Proxy: string,
		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => Add("ExtHostTerminalService", Method, Proxy, Build);

	const AddShell = (
		Method: string,
		Proxy: string,
		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => Add("ExtHostTerminalShellIntegration", Method, Proxy, Build);

	AddTerminal(
		"$acceptProcessInput",

		"$acceptProcessInput",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessInput";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Data = TerminalArgumentOf(Payload, 1, "data", "input");

			const Text = TerminalStringOf(Data, Method, "Input");

			NoteTerminalPhase(State, Id, "Input");

			return [Id, Text];
		},
	);

	AddTerminal(
		"$acceptProcessShutdown",

		"$acceptProcessShutdown",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessShutdown";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Immediate =
				TerminalArgumentOf(
					Payload,

					1,

					"immediate",

					"isImmediate",
				) === true;

			NoteTerminalPhase(State, Id, "Shutdown");

			return [Id, Immediate];
		},
	);

	AddTerminal(
		"$acceptProcessRequestCwd",

		"$acceptProcessRequestCwd",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessRequestCwd";

			const Id = RequireLiveTerminal(State, Payload, Method);

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id];
		},
	);

	AddTerminal(
		"$acceptProcessRequestInitialCwd",

		"$acceptProcessRequestInitialCwd",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessRequestInitialCwd";

			const Id = RequireLiveTerminal(State, Payload, Method);

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id];
		},
	);

	AddTerminal(
		"$acceptProcessResize",

		"$acceptProcessResize",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessResize";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(
					Payload,

					1,

					"cols",

					"columns",

					"width",
				),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows", "height"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptProcessAckDataEvent",

		"$acceptProcessAckDataEvent",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessAckDataEvent";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const CharCount = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "charCount", "count"),

				Method,

				"CharCount",
			);

			return [Id, CharCount];
		},
	);

	AddTerminal(
		"$acceptTerminalSelection",

		"$acceptTerminalSelection",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalSelection";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Raw = TerminalArgumentOf(Payload, 1, "selection");

			const Selection = typeof Raw === "string" ? Raw : undefined;

			NoteTerminalPhase(State, Id, "Selection");

			return [Id, Selection];
		},
	);

	AddTerminal(
		"$acceptDefaultProfile",

		"$acceptDefaultProfile",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptDefaultProfile";

			const { Profile, AutomationProfile } = DefaultProfilesOf(
				Payload,

				Method,
			);

			const Mirror = TerminalMirrorOf(State);

			Mirror.DefaultProfile = Profile;

			Mirror.AutomationProfile = AutomationProfile;

			return [Profile, AutomationProfile];
		},
	);

	AddTerminal(
		"$acceptTerminalShellType",

		"$acceptTerminalShellType",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalShellType";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const ShellType = ShellTypeOf(
				TerminalArgumentOf(Payload, 1, "shellType", "shell"),
			);

			return [Id, ShellType];
		},
	);

	AddTerminal(
		"$acceptTerminalDimensions",

		"$acceptTerminalDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalDimensions";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "cols", "columns"),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalMaximumDimensions",

		"$acceptTerminalMaximumDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalMaximumDimensions";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "cols", "columns"),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalTitleChange",

		"$acceptTerminalTitleChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalTitleChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Name = TerminalStringOf(
				TerminalArgumentOf(Payload, 1, "name", "title"),

				Method,

				"Name",
			);

			return [Id, Name];
		},
	);

	AddTerminal(
		"$acceptTerminalProcessId",

		"$acceptTerminalProcessId",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalProcessId";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const ProcessId = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "processId", "pid"),

				Method,

				"ProcessId",
			);

			return [Id, ProcessId];
		},
	);

	AddTerminal(
		"$activateLink",

		"$activateLink",

		(Payload: any, State: ReverseState) => {
			const Method = "$activateLink";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const LinkId = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "linkId"),

				Method,

				"LinkId",
			);

			return [Id, LinkId];
		},
	);

	AddTerminal(
		"$acceptTerminalInteraction",

		"$acceptTerminalInteraction",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalInteraction";

			const Id = RequireLiveTerminal(State, Payload, Method);

			return [Id];
		},
	);

	AddTerminal(
		"$initEnvironmentVariableCollections",

		"$initEnvironmentVariableCollections",

		(Payload: any) => {
			const Collections = Array.isArray(Payload)
				? Payload
				: Array.isArray(Payload?.collections)
					? Payload.collections
					: [];

			return [Collections];
		},
	);

	AddShell(
		"$shellIntegrationChange",

		"$shellIntegrationChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellIntegrationChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const SupportsExecuteCommandApi =
				TerminalArgumentOf(
					Payload,

					1,

					"supportsExecuteCommandApi",

					"supportsExecuteCommand",
				) === true;

			return [Id, SupportsExecuteCommandApi];
		},
	);

	AddShell(
		"$cwdChange",

		"$cwdChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$cwdChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Raw = TerminalArgumentOf(Payload, 1, "cwd");

			const Cwd = typeof Raw === "string" ? Raw : "";

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id, Cwd];
		},
	);

	AddShell(
		"$shellExecutionStart",

		"$shellExecutionStart",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionStart";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const SupportsExecuteCommandApi =
				TerminalArgumentOf(
					Payload,

					1,

					"supportsExecuteCommandApi",

					"supportsExecuteCommand",
				) === true;

			const CommandLineRaw = TerminalArgumentOf(
				Payload,

				2,

				"commandLine",

				"command",
			);

			const CommandLine =
				typeof CommandLineRaw === "string" ? CommandLineRaw : "";

			const ConfidenceRaw = TerminalArgumentOf(
				Payload,

				3,

				"confidence",
			);

			const Confidence =
				typeof ConfidenceRaw === "number" &&
				Number.isFinite(ConfidenceRaw)
					? ConfidenceRaw
					: 0;

			const IsTrusted =
				TerminalArgumentOf(Payload, 4, "isTrusted") === true;

			const CwdRaw = TerminalArgumentOf(Payload, 5, "cwd");

			const Cwd = typeof CwdRaw === "string" ? CwdRaw : undefined;

			return [
				Id,

				SupportsExecuteCommandApi,

				CommandLine,

				Confidence,

				IsTrusted,

				Cwd,
			];
		},
	);

	AddShell(
		"$shellExecutionEnd",

		"$shellExecutionEnd",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionEnd";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const CommandLineRaw = TerminalArgumentOf(
				Payload,

				1,

				"commandLine",

				"command",
			);

			const CommandLine =
				typeof CommandLineRaw === "string" ? CommandLineRaw : "";

			const ConfidenceRaw = TerminalArgumentOf(
				Payload,

				2,

				"confidence",
			);

			const Confidence =
				typeof ConfidenceRaw === "number" &&
				Number.isFinite(ConfidenceRaw)
					? ConfidenceRaw
					: 0;

			const IsTrusted =
				TerminalArgumentOf(Payload, 3, "isTrusted") === true;

			const ExitCodeRaw = TerminalArgumentOf(
				Payload,

				4,

				"exitCode",
			);

			const ExitCode =
				typeof ExitCodeRaw === "number" &&
				Number.isFinite(ExitCodeRaw)
					? ExitCodeRaw
					: undefined;

			return [Id, CommandLine, Confidence, IsTrusted, ExitCode];
		},
	);

	AddShell(
		"$shellExecutionData",

		"$shellExecutionData",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionData";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Data = TerminalStringOf(
				TerminalArgumentOf(Payload, 1, "data"),

				Method,

				"Data",
			);

			return [Id, Data];
		},
	);

	AddShell(
		"$shellEnvChange",

		"$shellEnvChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellEnvChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const KeysRaw = TerminalArgumentOf(
				Payload,

				1,

				"shellEnvKeys",

				"keys",
			);

			const ValuesRaw = TerminalArgumentOf(
				Payload,

				2,

				"shellEnvValues",

				"values",
			);

			const Keys = (Array.isArray(KeysRaw) ? KeysRaw : []).map(
				(Each: any) => String(Each ?? ""),
			);

			const Values = (Array.isArray(ValuesRaw) ? ValuesRaw : []).map(
				(Each: any) => String(Each ?? ""),
			);

			const IsTrusted =
				TerminalArgumentOf(Payload, 3, "isTrusted") === true;

			return [Id, Keys, Values, IsTrusted];
		},
	);

	AddTerminal(
		"$acceptDidExecuteCommand",

		"$acceptDidExecuteCommand",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptDidExecuteCommand";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Raw = TerminalArgumentOf(Payload, 1, "command");

			let Record: any;

			if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
				Record = Raw;
			} else if (typeof Raw === "string") {
				Record = { commandLine: Raw };
			} else if (
				Payload &&
				typeof Payload === "object" &&
				!Array.isArray(Payload)
			) {
				Record = Payload;
			} else {
				Record = {};
			}

			const Command: any = {
				commandLine:
					typeof Record.commandLine === "string"
						? Record.commandLine
						: typeof Record.command === "string"
							? Record.command
							: "",

				cwd:
					typeof Record.cwd === "string" ? Record.cwd : undefined,

				exitCode:
					typeof Record.exitCode === "number" &&
					Number.isFinite(Record.exitCode)
						? Record.exitCode
						: undefined,

				output:
					typeof Record.output === "string"
						? Record.output
						: undefined,
			};

			return [Id, Command];
		},
	);

	AddShell(
		"$closeTerminal",

		"$closeTerminal",

		(Payload: any) => {
			const Method = "$closeTerminal";

			const Id = TerminalIdOf(Payload, Method);

			return [Id];
		},
	);

	for (const [Alias, Canonical] of [
		[
			"ExtHostTerminalService$acceptTerminalOpened",
			"$acceptTerminalOpened",
		],
		[
			"ExtHostTerminalService$acceptTerminalClosed",
			"$acceptTerminalClosed",
		],
		[
			"ExtHostTerminalService$acceptActiveTerminalChanged",
			"$acceptActiveTerminalChanged",
		],
		[
			"ExtHostTerminalService$acceptTerminalProcessData",
			"$acceptTerminalProcessData",
		],
	] as const) {
		Routes[Alias] = TerminalAliasNotification(Canonical, Canonical);
	}

	return Routes;
}

// =========================================================================
// Task provider flow (wave 3 / C6 item 6).
//
// The vanilla `ExtHostTask` proxy owns `$provideTasks`, `$resolveTask`,
// `$onWillStartTask`, `$onDidStartTask`, `$onDidStartTaskProcess`,
// `$onDidEndTaskProcess` and `$OnDidEndTask` (capital `O`). The MainThread
// task APIs (`$fetchTasks`, `$executeTask`, `$getTaskExecution`,
// `$terminateTask`, `$createTaskId`, `$registerTaskProvider`, ...) live on
// Mountain's side and are not methods of `ExtHostTask`; the legacy
// `ExtHostTaskService$*` reverse names therefore adapt to the ext-host side
// of the same state machine: fetch invokes `$provideTasks` for every
// registered provider and merges the DTOs, execute emits the start events,
// and terminate emits the end event.
// =========================================================================

/** One task provider reference carried by a reverse payload or Relay. */
interface TaskFlowProviderRef {
	readonly Handle: number;
	readonly Type: string;
}

/** Normalizes one provider reference (`{handle,type}`, `[handle,type]`). */
function TaskFlowProviderOf(Raw: any): TaskFlowProviderRef | undefined {

	if (Array.isArray(Raw)) {
		const Handle = Number(Raw[0]);

		return Number.isFinite(Handle)
			? { Handle, Type: String(Raw[1] ?? "") }
			: undefined;
	}

	if (Raw && typeof Raw === "object") {
		const HandleRaw =
			Raw.handle ?? Raw.Handle ?? Raw.providerHandle;

		const Handle = Number(
			HandleRaw && typeof HandleRaw === "object"
				? HandleRaw.value ?? HandleRaw.Value
				: HandleRaw,
		);

		if (Number.isFinite(Handle)) {
			return {
				Handle,

				Type: String(Raw.type ?? Raw.Type ?? ""),
			};
		}
	}

	return undefined;
}

/** Resolves the provider list from a payload, then from Relay capture. */
function TaskFlowProvidersOf(Payload: any): TaskFlowProviderRef[] {

	let Raw: any;

	if (Array.isArray(Payload)) {
		const Second = Payload[1];

		Raw = Array.isArray(Second) ? Second : Second?.providers;
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.providers;

		if (Raw === undefined && Payload.handle !== undefined) {
			Raw = [Payload];
		}
	}

	const Listed = (Array.isArray(Raw) ? Raw : [])
		.map(TaskFlowProviderOf)
		.filter(Boolean) as TaskFlowProviderRef[];

	if (Listed.length > 0) return Listed;

	return TaskProviderEntries().map((Entry) => ({
		Handle: Entry.Handle,

		Type: Entry.Type,
	}));
}

/** Returns the filter of a fetch payload. */
function TaskFlowFilterOf(Payload: any): any {

	if (Array.isArray(Payload)) return Payload[0];

	if (Payload && typeof Payload === "object") {
		return Payload.filter ?? Payload.Filter;
	}

	return undefined;
}

/** Unwraps the task DTO from `[task, options]` or `{ task, ... }`. */
function TaskFlowTaskOf(Payload: any): any {

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		if (!First || typeof First !== "object") return undefined;

		if (First.task && typeof First.task === "object") return First.task;

		return First;
	}

	if (Payload && typeof Payload === "object") {
		if (Payload.task && typeof Payload.task === "object") {
			return Payload.task;
		}

		return Payload;
	}

	return undefined;
}

/** Returns the options object of an execute/terminate payload. */
function TaskFlowOptionsOf(Payload: any): any {

	if (Array.isArray(Payload)) {
		const Second = Payload[1];

		return Second &&
			typeof Second === "object" &&
			!Array.isArray(Second)
			? Second
			: {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
}

/** Extracts a stable task/execution id as a string. */
function TaskFlowIdOf(Task: any, Fallback?: any): string {

	const Raw =
		Task?._id ??
		Task?.id ??
		Task?.taskId ??
		Task?.executionId ??
		Fallback;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return `task-${Raw}`;
	}

	return "";
}

/** Returns the task type from a task or handle DTO. */
function TaskFlowTypeOf(Task: any): string {

	const Type =
		Task?.definition?.type ??
		Task?.type ??
		Task?.task?.definition?.type;

	return typeof Type === "string" ? Type : "";
}

/** Builds the `validTypes` map passed to `$provideTasks`. */
function TaskFlowValidTypesOf(
	Providers: TaskFlowProviderRef[],
): Record<string, boolean> {

	const Valid: Record<string, boolean> = {
		process: true,

		shell: true,
	};

	for (const Provider of Providers) {
		if (Provider.Type) Valid[Provider.Type] = true;
	}

	return Valid;
}

/** Finds the provider that owns a task type. */
function TaskFlowProviderForType(
	Providers: TaskFlowProviderRef[],
	Type: string,
): TaskFlowProviderRef | undefined {

	if (Type) {
		const Match = Providers.find(
			(Provider) => Provider.Type === Type,
		);

		if (Match) return Match;
	}

	return undefined;
}

/** Extracts task DTOs from `$provideTasks`'s `{tasks, extension}` reply. */
function TaskFlowDtosOf(Result: any): any[] {

	if (Array.isArray(Result)) return Result;

	if (Result && Array.isArray(Result.tasks)) return Result.tasks;

	if (Result && Result.task && typeof Result.task === "object") {
		return [Result.task];
	}

	return [];
}

/** Normalizes one error-like failure into a short detail string. */
function TaskFlowFailureText(Failure: unknown): string {

	if (Failure instanceof Error) return Failure.message;

	return String(Failure ?? "unknown");
}

/** Invokes `$provideTasks` for every selected provider and merges the DTOs. */
async function TaskFlowProvideTasks(
	State: ReverseState,
	Providers: TaskFlowProviderRef[],
	FilterType?: string,
): Promise<any[]> {

	const Selected = FilterType
		? Providers.filter(
				(Provider) =>
					!Provider.Type || Provider.Type === FilterType,
			)
		: Providers;

	if (Selected.length === 0) return [];

	const ValidTypes = TaskFlowValidTypesOf(Providers);

	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	const Tasks: any[] = [];

	let Answered = 0;

	let FirstError: unknown;

	for (const Provider of Selected) {
		try {
			const Result = await ExtHostTask.$provideTasks(
				Provider.Handle,

				ValidTypes,
			);

			Answered += 1;

			Tasks.push(...TaskFlowDtosOf(Result));
		} catch (Failure) {
			if (FirstError === undefined) FirstError = Failure;
		}
	}

	if (Answered === 0 && FirstError !== undefined) {
		throw new GrpcError(
			GrpcStatus.Internal,

			`Cocoon:Reverse:TaskProviderFailed:fetchTasks:${TaskFlowFailureText(FirstError)}`,
		);
	}

	return Tasks;
}

/** Emits the ext-host task start lifecycle for one execution. */
async function TaskFlowStart(
	State: ReverseState,
	Task: any,
	ExecutionId: string,
	StartId: string,
	TerminalId: number,
): Promise<void> {

	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	const Definition =
		Task?.definition && typeof Task.definition === "object"
			? Task.definition
			: {};

	await ExtHostTask.$onWillStartTask(ExecutionId, StartId);

	await ExtHostTask.$onDidStartTask(
		{ id: ExecutionId, task: Task },

		TerminalId,

		Definition,

		StartId,
	);
}

/** Emits the ext-host task end lifecycle for one execution. */
async function TaskFlowEnd(
	State: ReverseState,
	ExecutionId: string,
	ExitCode?: number,
	StartId?: string,
): Promise<void> {

	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	if (typeof ExitCode === "number" && Number.isFinite(ExitCode)) {
		await ExtHostTask.$onDidEndTaskProcess({
			exitCode: ExitCode,

			id: ExecutionId,
		});
	}

	await ExtHostTask.$OnDidEndTask({ id: ExecutionId }, StartId);
}

/** Handles `ExtHostTaskService$fetchTasks` and its vanilla aliases. */
async function TaskFlowFetch(
	State: ReverseState,
	Payload: any,
	_Method: string,
): Promise<any[]> {

	const DirectHandle = Array.isArray(Payload)
		? Payload[0]
		: Payload?.handle;

	const DirectValidTypes = Array.isArray(Payload)
		? Payload[1]
		: Payload?.validTypes;

	if (
		DirectHandle !== undefined &&
		DirectHandle !== null &&
		DirectValidTypes &&
		typeof DirectValidTypes === "object" &&
		!Array.isArray(DirectValidTypes) &&
		DirectValidTypes.providers === undefined
	) {
		const Handle = Number(DirectHandle);

		if (Number.isFinite(Handle)) {
			const ExtHostTask = ProxyOf(State, "ExtHostTask");

			const Result = await ExtHostTask.$provideTasks(
				Handle,

				DirectValidTypes,
			);

			return TaskFlowDtosOf(Result);
		}
	}

	const Providers = TaskFlowProvidersOf(Payload);

	const Filter = TaskFlowFilterOf(Payload);

	const FilterType =
		typeof Filter?.type === "string" && Filter.type.length > 0
			? Filter.type
			: undefined;

	if (Providers.length === 0) {
		// No extension provider is registered: an empty task list is the
		// honest answer (the local shell/process path is Mountain's own).
		return [];
	}

	return TaskFlowProvideTasks(State, Providers, FilterType);
}

/** Handles `ExtHostTaskService$executeTask` and its vanilla aliases. */
async function TaskFlowExecute(
	State: ReverseState,
	Payload: any,
	Method: string,
): Promise<any> {

	const Task = TaskFlowTaskOf(Payload);

	if (!Task || typeof Task !== "object") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTask:${Method}`,
		);
	}

	const Options = TaskFlowOptionsOf(Payload);

	const Providers = TaskFlowProvidersOf(Payload);

	const Type = TaskFlowTypeOf(Task);

	const Provider = TaskFlowProviderForType(Providers, Type);

	if (!Provider && Type !== "shell" && Type !== "process") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskProvider:${Method}:${Type || "unknown"}`,
		);
	}

	const ExecutionId = TaskFlowIdOf(
		Task,

		Options.runId ?? Options.RunId,
	);

	if (!ExecutionId) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	const StartId =
		typeof Options.startId === "string" && Options.startId.length > 0
			? Options.startId
			: ExecutionId;

	const TerminalId =
		typeof Options.terminalId === "number" &&
		Number.isFinite(Options.terminalId)
			? Options.terminalId
			: 0;

	const Resolved = Task._id ? Task : { ...Task, _id: ExecutionId };

	await TaskFlowStart(
		State,
		Resolved,
		ExecutionId,
		StartId,
		TerminalId,
	);

	return { id: ExecutionId, task: Resolved };
}

/** Handles `ExtHostTaskService$getTaskExecution` and its aliases. */
async function TaskFlowGetExecution(
	State: ReverseState,
	Payload: any,
	Method: string,
): Promise<any> {

	const Task = TaskFlowTaskOf(Payload);

	if (!Task || typeof Task !== "object") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTask:${Method}`,
		);
	}

	const Options = TaskFlowOptionsOf(Payload);

	const Providers = TaskFlowProvidersOf(Payload);

	const Type = TaskFlowTypeOf(Task);

	const Provider = TaskFlowProviderForType(Providers, Type);

	const KnownId = TaskFlowIdOf(Task, Options.runId ?? Options.RunId);

	if (!KnownId && Provider) {
		const Provided = await TaskFlowProvideTasks(
			State,

			[Provider],
		);

		const Name = Task?.name ?? Task?.definition?.name;

		const Match = Provided.find((Candidate: any) => {
			const CandidateId = TaskFlowIdOf(Candidate);

			if (CandidateId && CandidateId === KnownId) return true;

			const CandidateName =
				Candidate?.name ?? Candidate?.definition?.name;

			return Boolean(Name && CandidateName === Name);
		});

		if (Match) {
			const Id = TaskFlowIdOf(Match) || TaskFlowIdOf(Task);

			return {
				id: Id,

				task: { ...Task, ...Match, _id: Id },
			};
		}
	}

	const ExecutionId = KnownId || TaskFlowIdOf(Task);

	if (!ExecutionId) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	return { id: ExecutionId, task: { ...Task, _id: ExecutionId } };
}

/** Handles `ExtHostTaskService$terminateTask` and its vanilla aliases. */
async function TaskFlowTerminate(
	State: ReverseState,
	Payload: any,
	Method: string,
): Promise<any> {

	const Raw = Array.isArray(Payload)
		? Payload[0]
		: Payload?.execution ?? Payload;

	const Options = TaskFlowOptionsOf(Payload);

	const Task = Raw && typeof Raw === "object" ? Raw : undefined;

	const ExecutionId = TaskFlowIdOf(
		Task,

		typeof Raw === "string" || typeof Raw === "number"
			? Raw
			: Options.runId ?? Options.RunId,
	);

	if (!ExecutionId) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	const ExitCode =
		typeof Options.exitCode === "number" &&
		Number.isFinite(Options.exitCode)
			? Options.exitCode
			: undefined;

	const StartId =
		typeof Options.startId === "string" &&
		Options.startId.length > 0
			? Options.startId
			: undefined;

	await TaskFlowEnd(State, ExecutionId, ExitCode, StartId);

	return { id: ExecutionId, terminated: true };
}

/** Builds the vanilla task notifications (start/process/end). */
function TaskFlowNotificationRoutes(): Readonly<
	Record<string, ReverseRoute>
> {

	const OnWillStartTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onWillStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const TaskId = TaskFlowIdOf(
				Args[0] && typeof Args[0] === "object" ? Args[0] : undefined,

				Args[0],
			);

			const StartId =
				Args[1] !== undefined
					? TaskFlowIdOf(
							Args[1] && typeof Args[1] === "object"
								? Args[1]
								: undefined,

							Args[1],
						)
					: TaskId;

			const ExtHostTask = ProxyOf(State, "ExtHostTask");

			await ExtHostTask.$onWillStartTask(TaskId, StartId);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidStartTask: ReverseRoute = {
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
	};

	const OnDidStartTaskProcess: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidStartTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTaskProcess: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$OnDidEndTask(Args[0], Args[1]);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	return {
		"ExtHostTask$OnDidEndTask": OnDidEndTask,

		"ExtHostTask$onDidEndTask": OnDidEndTask,

		"ExtHostTask$onDidEndTaskProcess": OnDidEndTaskProcess,

		"ExtHostTask$onDidStartTask": OnDidStartTask,

		"ExtHostTask$onDidStartTaskProcess": OnDidStartTaskProcess,

		"ExtHostTask$onWillStartTask": OnWillStartTask,

		"ExtHostTaskService$OnDidEndTask": OnDidEndTask,

		"ExtHostTaskService$onWillStartTask": OnWillStartTask,
	};
}

/** Builds the task fetch/execute/get/terminate reverse requests. */
function TaskFlowRequestRoutes(): Readonly<Record<string, ReverseRoute>> {

	const Fetch: ReverseRoute = {
		Kind: "Request",

		Proxy: "$provideTasks",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowFetch(State, Payload, "fetchTasks"),

		Shape: "ExtHostTask",
	};

	const Execute: ReverseRoute = {
		Kind: "Request",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowExecute(State, Payload, "executeTask"),

		Shape: "ExtHostTask",
	};

	const GetExecution: ReverseRoute = {
		Kind: "Request",

		Proxy: "$provideTasks",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowGetExecution(State, Payload, "getTaskExecution"),

		Shape: "ExtHostTask",
	};

	const Terminate: ReverseRoute = {
		Kind: "Request",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowTerminate(State, Payload, "terminateTask"),

		Shape: "ExtHostTask",
	};

	return {
		"ExtHostTask$executeTask": Execute,

		"ExtHostTask$fetchTasks": Fetch,

		"ExtHostTask$getTaskExecution": GetExecution,

		"ExtHostTask$provideTasks": Fetch,

		"ExtHostTask$terminateTask": Terminate,

		"ExtHostTaskService$executeTask": Execute,

		"ExtHostTaskService$fetchTasks": Fetch,

		"ExtHostTaskService$getTaskExecution": GetExecution,

		"ExtHostTaskService$terminateTask": Terminate,
	};
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	TaskFlowNotificationRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	TaskFlowRequestRoutes(),
);

/** Builds the terminal reverse request routes (canonical and aliases). */
function TerminalRequests(): Record<string, ReverseRoute> {

	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Method: string,
		Proxy: string,
		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => {
		const Route = CallRoute(
			"Request",

			"ExtHostTerminalService",

			Proxy,

			Build,
		);

		Routes[Method] = Route;

		Routes[TerminalAliasOf("ExtHostTerminalService", Method)] = Route;
	};

	Add(
		"$acceptProcessRequestLatency",

		"$acceptProcessRequestLatency",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessRequestLatency";

			const Id = RequireLiveTerminal(State, Payload, Method);

			return [Id];
		},
	);

	Add(
		"$startExtensionTerminal",

		"$startExtensionTerminal",

		(Payload: any, State: ReverseState) => {
			const Method = "$startExtensionTerminal";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const RawDimensions = TerminalArgumentOf(
				Payload,

				1,

				"initialDimensions",

				"dimensions",
			);

			let InitialDimensions: any;

			if (RawDimensions && typeof RawDimensions === "object") {
				const Columns = Number(
					RawDimensions.columns ?? RawDimensions.cols,
				);

				const Rows = Number(RawDimensions.rows);

				if (
					Number.isFinite(Columns) &&
					Number.isFinite(Rows) &&
					Columns > 0 &&
					Rows > 0
				) {
					InitialDimensions = { columns: Columns, rows: Rows };
				}
			}

			return [Id, InitialDimensions];
		},
	);

	Add(
		"$provideLinks",

		"$provideLinks",

		(Payload: any, State: ReverseState) => {
			const Method = "$provideLinks";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const LineRaw = TerminalArgumentOf(Payload, 1, "line");

			const Line = typeof LineRaw === "string" ? LineRaw : "";

			return [Id, Line];
		},
	);

	Add(
		"$provideTerminalCompletions",

		"$provideTerminalCompletions",

		(Payload: any) => {
			const Method = "$provideTerminalCompletions";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const Options =
				TerminalArgumentOf(Payload, 1, "options") ?? {};

			return [Id, Options, CancellationTokenStub];
		},
	);

	Add(
		"$provideTerminalQuickFixes",

		"$provideTerminalQuickFixes",

		(Payload: any) => {
			const Method = "$provideTerminalQuickFixes";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const MatchResult =
				TerminalArgumentOf(Payload, 1, "matchResult") ?? {};

			return [Id, MatchResult, CancellationTokenStub];
		},
	);

	Add(
		"$createContributedProfileTerminal",

		"$createContributedProfileTerminal",

		(Payload: any) => {
			const Method = "$createContributedProfileTerminal";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const Options =
				TerminalArgumentOf(Payload, 1, "options") ?? {};

			return [Id, Options];
		},
	);

	return Routes;
}

/** Unwraps a file-system request payload object. */
function FsRecordOf(Payload: any): any {

	if (
		Array.isArray(Payload) &&
		Payload[0] &&
		typeof Payload[0] === "object" &&
		!Array.isArray(Payload[0])
	) {
		return Payload[0];
	}

	return Payload && typeof Payload === "object" && !Array.isArray(Payload)
		? Payload
		: {};
}

/** Extracts a file-system watch session (number or string key). */
function FsSessionOf(Payload: any, Method: string): number | string {

	const Record = FsRecordOf(Payload);

	const Raw =
		Record.session ??
		Record.sessionId ??
		Record.sessionID ??
		Record.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) {
		return /^-?\d+(?:\.\d+)?$/.test(Raw) ? Number(Raw) : Raw;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSession:${Method}`,
	);
}

/** Extracts a numeric file descriptor from a file-system request. */
function FsFdOf(Payload: any, Method: string): number {

	const Record = FsRecordOf(Payload);

	const Raw =
		Record.fd ??
		Record.fileDescriptor ??
		Record.descriptor ??
		Record.handleFd;

	const Fd =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Fd) || Fd < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingFileDescriptor:${Method}`,
		);
	}

	return Fd;
}

/** Extracts a numeric field (`pos`, `length`) from a file-system request. */
function FsNumberFieldOf(
	Payload: any,
	Keys: string[],
	Method: string,
	Required: boolean,
): number {

	const Record = FsRecordOf(Payload);

	let Raw: any;

	for (const Key of Keys) {
		if (Record[Key] !== undefined) {
			Raw = Record[Key];

			break;
		}
	}

	const Num =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Num) || Num < 0) {
		if (!Required) return 0;

		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingArgument:${Method}:${Keys[0]}`,
		);
	}

	return Num;
}

// =========================================================================
// Wave 3 editor / selection / active-editor / tab event flow
// (wave3-editor-events).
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
