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
 *   - `webview.message` / `$onDidReceiveMessage` / `$onMessage` ->
 *     `ExtHostWebviews.$onMessage(handle, JSON, buffers)`; `buffers` is
 *     `{ value: [] }` for a message without binary payloads and a real
 *     `SerializableObjectWithBuffers` holding `VSBuffer` entries for base64 /
 *     number-array buffers in `buffers` (or Sky's `{ message, transfer |
 *     arrayBuffers }` wrapper).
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
 *   - `$activate` (request) -> `ExtHostExtensionService.$activate(extensionId, reason)`
 *     for Mountain's exact-id activation requests (`{ extensionId, reason }`,
 *     a bare id string or `[extensionId, reason]`). The id is sent as a string
 *     (`ExtensionIdentifier.toKey` accepts strings), and `reason` is normalized
 *     to `{ startup, extensionId: { value }, activationEvent }` with
 *     `activationEvent` defaulting to `*`. The ext host's boolean reply is
 *     forwarded: `true` when the id is in `myRegistry` and activation was
 *     attempted, `false` when the id was ignored as unknown.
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
 *     `scm.provideSecondaryOriginalResource` and
 *     `ExtHostSCM$provideSecondaryOriginalResource` map the secondary
 *     quick-diff provider to `ExtHostSCM.$provideSecondaryOriginalResource`;
 *     `quickDiff.provideOriginalResource` /
 *     `ExtHostQuickDiff$provideOriginalResource` map a contributed
 *     `workspace.registerQuickDiffProvider` handle to
 *     `ExtHostQuickDiff.$provideOriginalResource`. `ExtHostSCM$provideOriginalResource`
 *     is the vanilla alias for the primary SCM route.
 *   - `scm.provideHistoryItems` (request) ->
 *     `ExtHostSCM.$provideHistoryItems(handle, options, CancellationTokenStub)`.
 *   - `scm.provideHistoryItemChanges` (request) ->
 *     `ExtHostSCM.$provideHistoryItemChanges(handle, historyItemId,
 *     historyItemParentId, CancellationTokenStub)`; `scm.provideHistoryItemRefs`
 *     -> `$provideHistoryItemRefs(handle, historyItemRefs, token)`;
 *     `scm.resolveHistoryItem` -> `$resolveHistoryItem(handle, historyItemId,
 *     token)`; `scm.resolveHistoryItemChatContext` ->
 *     `$resolveHistoryItemChatContext(handle, historyItemId, token)`;
 *     `scm.resolveHistoryItemChangeRangeChatContext` ->
 *     `$resolveHistoryItemChangeRangeChatContext(handle, historyItemId,
 *     historyItemParentId, path, token)` and
 *     `scm.resolveHistoryItemRefsCommonAncestor` ->
 *     `$resolveHistoryItemRefsCommonAncestor(handle, historyItemRefs, token)`.
 *     Each also accepts the vanilla `ExtHostSCM$<method>` spelling; a missing
 *     `historyItemId` rejects with `Cocoon:Reverse:MissingHistoryItemId:<method>`.
 *   - `scm.provideArtifactGroups` (request) ->
 *     `ExtHostSCM.$provideArtifactGroups(handle, CancellationTokenStub)`.
 *   - `scm.provideArtifacts` (request) ->
 *     `ExtHostSCM.$provideArtifacts(handle, group, CancellationTokenStub)`.
 *   - `scm.validateInput` (request) ->
 *     `ExtHostSCM.$validateInput(handle, value, cursorPosition)`.
 *   - Wave 8 SCM workbench callbacks (appended at the end of this file):
 *     `$onInputBoxValueChange` / `ExtHostSCM$onInputBoxValueChange`
 *     (notification) -> `ExtHostSCM.$onInputBoxValueChange(handle, value)`;
 *     `$setSelectedSourceControl` / `ExtHostSCM$setSelectedSourceControl`
 *     (notification) -> `ExtHostSCM.$setSelectedSourceControl(handle)` with a
 *     missing/`null` handle clearing the selection; `$executeResourceCommand` /
 *     `ExtHostSCM$executeResourceCommand` (request) ->
 *     `ExtHostSCM.$executeResourceCommand(sourceControlHandle, groupHandle,
 *     resourceHandle, preserveFocus)` and returns the ext-host command result.
 *     Positional arrays and named object fields are both accepted. State
 *     machine: `InputBoxIdle -> ValueChanged -> Notified`; `SelectedProvider ->
 *     Selected -> Notified`.
 *   - `webview.deserialize` (request) ->
 *     `ExtHostWebviewPanels.$deserializeWebviewPanel(handle, viewType, initData, position)`
 *     for restored webview panels; `position` defaults to `0`.
 *   - `ExtHostCustomEditors$onSaveCustomDocument` (request) ->
 *     `ExtHostCustomEditors.$onSave(resourceComponents, viewType, CancellationTokenStub)`.
 *     Mountain's legacy `[identifier, tokenId]` payload is normalized (the
 *     identifier's `resource` is passed through `NormalizeUri`).
 *   - `ExtHostCustomEditors$resolveCustomEditor` (notification) ->
 *     `ExtHostCustomEditors.$resolveCustomEditor(resource, handle, viewType, initData, position, CancellationTokenStub)`.
 *     Accepts both the legacy Mountain `[resource, viewType, handle]` order
 *     and the vanilla `(resource, handle, viewType, initData, position, token)`
 *     order; a minimal `initData` is synthesized when absent.
 *   - `ExtHostCustomEditors$createCustomDocument` / `$disposeCustomDocument`
 *     (request/notification) -> `ExtHostCustomEditors.$createCustomDocument(resource, viewType, backupId, untitledDocumentData, CancellationTokenStub)`
 *     (returns `{ editable }`) / `$disposeCustomDocument(resource, viewType)`.
 *   - `ExtHostCustomEditors$onSave` / `$onSaveAs` / `$revert` (request) ->
 *     `ExtHostCustomEditors.$onSave(resource, viewType, CancellationTokenStub)`
 *     / `$onSaveAs(resource, viewType, targetResource, CancellationTokenStub)`
 *     / `$revert(resource, viewType, CancellationTokenStub)`. The existing
 *     `ExtHostCustomEditors$onSaveCustomDocument` route remains the legacy
 *     alias for `$onSave`.
 *   - `ExtHostCustomEditors$undo` / `$redo` (request) ->
 *     `ExtHostCustomEditors.$undo(resource, viewType, editId, isDirty)` /
 *     `$redo(resource, viewType, editId, isDirty)`.
 *   - `ExtHostCustomEditors$resolveCustomEditorOutline` (request) ->
 *     `ExtHostCustomEditors.$resolveCustomEditorOutline(handle, viewType, resource, CancellationTokenStub)`.
 *   - `ExtHostCustomEditors$resolveCustomEditorInlineDiff` (request) ->
 *     `ExtHostCustomEditors.$resolveCustomEditorInlineDiff(originalResource, modifiedResource, handle, viewType, initData, position, CancellationTokenStub)`.
 *   - `ExtHostCustomEditors$resolveCustomEditorSideBySideDiff` (request) ->
 *     `ExtHostCustomEditors.$resolveCustomEditorSideBySideDiff(originalResource, modifiedResource, webviewHandles, viewType, initData, position, CancellationTokenStub)`.
 *   - `ExtHostCustomEditors$disposeEdits` / `$onMoveCustomEditor`
 *     (notifications) -> `ExtHostCustomEditors.$disposeEdits(resource, viewType, editIds)`
 *     / `$onMoveCustomEditor(handle, newResource, viewType)`.
 *   - `ExtHostCustomEditors$backup` (request) ->
 *     `ExtHostCustomEditors.$backup(resource, viewType, CancellationTokenStub)`.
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
 *     completions, folding), structural diff normalizes its context to
 *     `{ changes }`, paste/drop edits synthesize a `requestId` of `0` when
 *     absent, multi-document highlights normalize `otherModels`, and every
 *     call ends with `CancellationTokenStub`. `$prepareCallHierarchy` /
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
 *     `$acceptModelSaved(uri)`, plus document metadata
 *     `$acceptModelLanguageChanged(uri, languageId)`,
 *     `$acceptDirtyStateChanged(uri, isDirty)`,
 *     `$acceptReadonlyStateChanged(uri, isReadonly)` and
 *     `$acceptEncodingChanged(uri, encoding)` (each also accepted as
 *     `ExtHostDocuments$<method>`). Full-content `$acceptModelChanged`
 *     (`changes: []`, `content`) is converted to a full-document change using
 *     the line mirror kept on `ReverseState.Documents`.
 *   - `document.willSave` -> `ExtHostDocumentSaveParticipant.$participateInSave(uri, reason)`.
 *   - File-operation notifications (`$acceptDidCreateFiles` /
 *     `$acceptDidDeleteFiles` / `$acceptDidRenameFiles`) ->
 *     `ExtHostFileSystemEventService.$onDidRunFileOperation(operation, files)`
 *     with `FileOperation.CREATE` (0), `DELETE` (1) and `MOVE` (2) and vanilla
 *     `{ target }` / `{ source, target }` entries. The matching will-event
 *     request `$onWillRunFileOperation` (alias
 *     `ExtHostFileSystemEventService$onWillRunFileOperation`) ->
 *     `ExtHostFileSystemEventService.$onWillRunFileOperation(operation, files,
 *     timeout, CancellationTokenStub)` and returns the ext host's
 *     `{ edit, extensionNames }` participant result; see the Wave 6 section
 *     at the end of this file.
 *   - `$onDidReceiveMessage` -> `ExtHostWebviews.$onMessage(handle, JSON, buffers)` (same base64/VSBuffer forwarding as `webview.message`);
 *     `$acceptActiveColorTheme` -> `ExtHostTheming.$onColorThemeChange(type)`
 *     (kind 1/3/4 -> `light`/`hcDark`/`hcLight`, else `dark`).
 *   - Language lifecycle notifications (wave 6) -> `ExtHostLanguages`:
 *     `$acceptLanguageIds` (alias `ExtHostLanguages$acceptLanguageIds`) ->
 *     `$acceptLanguageIds(ids)` for `vscode.languages.getLanguages()` and
 *     `$acceptSyntaxHighlightingThemeChanged` (alias
 *     `ExtHostLanguages$acceptSyntaxHighlightingThemeChanged`) ->
 *     `$acceptSyntaxHighlightingThemeChanged()` for
 *     `onDidChangeSyntaxHighlighting`.
 *   - Secret-change notification (wave 6) -> `ExtHostSecretState`:
 *     `$onDidChangePassword` (alias `ExtHostSecretState$onDidChangePassword`)
 *     -> `$onDidChangePassword({ extensionId, key })` for
 *     `context.secrets.onDidChange`.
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
 *     `executeTask` resolves the provider task through `$resolveTask` when a
 *     provider answers, emits `$onWillStartTask`/`$onDidStartTask` and then
 *     `$onDidStartTaskProcess` (payload `processId`/`pid`, else `0`),
 *     `terminateTask` emits `$onDidEndTaskProcess`/`$OnDidEndTask`, and
 *     `getTaskExecution` resolves a task through `$provideTasks` when the
 *     payload carries no id.
 *     Provider handles come from the payload's `providers` list (Mountain's
 *     `FeatureState::Tasks` registry) merged with `Protocol/Relay`'s
 *     `TaskProviderEntries()` capture; the payload wins on a handle collision.
 *   - Authentication notifications/requests -> `ExtHostAuthentication`:
 *     `$onDidChangeAuthenticationSessions(id, label, filter)` for
 *     `$onDidChangeAuthenticationSessions`, and
 *     `ExtHostAuthentication$getSession` / `ExtHostAuthentication$getAccounts`
 *     call vanilla `$getSessions(providerId, scopes, options)` (returning the
 *     first session, or accounts derived from the sessions).
 *   - Workspace-trust notifications -> `ExtHostWorkspace`:
 *     `$onDidGrantWorkspaceTrust` (and the `ExtHostWorkspace$` alias) calls
 *     `$onDidGrantWorkspaceTrust()`, and `$onDidChangeWorkspaceTrustedFolders`
 *     (plus its alias) calls `$onDidChangeWorkspaceTrustedFolders()`.
 *   - MCP state routes -> `ExtHostMcp`: `$onDidChangeMcpServerDefinitions`
 *     forwards the normalized `servers` array to
 *     `$onDidChangeMcpServerDefinitions(servers)`; `$resolveMcpLaunch` (request)
 *     calls `$resolveMcpLaunch(collectionId, label)`; `$sendMessage` and
 *     `$stopMcp` call the matching ext-host methods. Each also has an
 *     `ExtHostMcp$<method>` alias.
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
 *     `$onDidChangeBreakpoints` (legacy fan-back from Vine/Mountain
 *     `DebugLifecycle`) and `ExtHostDebugService$acceptBreakpointsDelta` both
 *     map to `ExtHostDebugService.$acceptBreakpointsDelta({ added?, changed?,
 *     removed? })`, converting source/function/data breakpoint records to
 *     vanilla `IBreakpointDTO` (0-based `line`/`character`, URI components)
 *     and removed entries to ids.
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
 * - `$shutdown`, `extensionHost.close` and `extensionHost.reload` (notifications)
 *   send the vanilla `MessageType.Terminate` frame through the Cocoon-side
 *   `RPCProtocol` so the ext host runs `ExtensionHostMain.terminate` (drain
 *   extension locks, deactivate every activated extension, flush storage,
 *   exit). When the runtime classes or the underlying protocol are unavailable
 *   they answer `Cocoon:Reverse:Shutdown:Unavailable:<method>`. Reload is the
 *   same graceful terminate; Mountain owns relaunch/reattach.
 *
 * ## Limits
 *
 * - Covers Sky's `cocoon:notify`/`cocoon:request` methods (`webview.*`,
 *   `progress.cancel`, `tree.*`, `scm.*`, `debug.focusStackFrame`,
 *   `quickInput.*`, `decorations.provide`, `uri.handle`, `test.*`), Mountain's
 *   configuration (`configuration.changed`, `configuration.change`,
 *   `$acceptConfigurationChanged`, `$initializeConfiguration`), workspace,
 *   model/document, file-operation, terminal, task, debug-session,
 *   authentication, status-bar, command and tree-interaction calls, the
 *   extension-host control requests (`$activate`, `$activateByEvent`,
 *   `$deltaExtensions`)
 *   and the `$provide*`/`$prepare*` language-feature families.
 * - Wave 8 SCM callback routes (`$onInputBoxValueChange`,
 *   `$setSelectedSourceControl`, `$executeResourceCommand` and their
 *   `ExtHostSCM$*` aliases) call the ext host's `ExtHostSCM` methods directly.
 *   The two notifications are fire-and-forget (the ext host's `Promise<void>`
 *   reply is not awaited by vanilla `MainThreadSCM` either);
 *   `$executeResourceCommand` is a request and returns the extension command's
 *   result, or `undefined` when the source control, group or resource command
 *   is unknown. A `null`/absent selected handle clears the selection.
 * - Mountain legacy shim names with no vanilla ext-host method stay unmapped
 *   and answer explicit `Unmapped*` errors: `$acceptCommandExecuted` (this
 *   ext host has no executed-command event on `ExtHostCommands`),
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
 * - `search.provideFileSearchResults` / `search.provideTextSearchResults` /
 *   `search.provideAITextSearchResults` (aliases `$provideFileSearchResults`,
 *   `$provideTextSearchResults`, `$provideAITextSearchResults`) ->
 *   `ExtHostSearch.$provideFileSearchResults`/`$provideTextSearchResults`/
 *   `$provideAITextSearchResults(handle, session, query,
 *   CancellationTokenStub)` with `{ handle, session, query }`; matches stream
 *   back through the `MainThreadSearchShape` relay
 *   (`$handleFileMatch`/`$handleTextMatch`) to Mountain's search collector, so
 *   the route resolves with the completion stats. `search.clearCache` /
 *   `$clearCache` -> `ExtHostSearch.$clearCache(cacheKey)`;
 *   `search.getAIName` / `$getAIName` -> `ExtHostSearch.$getAIName(handle)`;
 *   `search.enableExtensionHostSearch` / `$enableExtensionHostSearch` ->
 *   `ExtHostSearch.$enableExtensionHostSearch()`. This VS Code build has no
 *   `$endFileSearch`/`$endTextSearch` methods: a search ends when the
 *   `$provide*` promise settles and cached sessions are cancelled through
 *   `$clearCache`.
 * - `tunnel.forwardPort` (alias `ExtHostTunnelService$forwardPort`) ->
 *   `ExtHostTunnelService.$forwardPort(tunnelOptions,
 *   tunnelCreationOptions)`; Mountain's `env.asExternalUri` resolver uses it
 *   to open a tunnel on demand when a loopback remote URI has no matching
 *   tunnel entry.
 * - Decoration and URI provider handles are only known after the ext host
 *   relays its registration through `Protocol/Relay`; `decorations.provide`
 *   falls back to probing handles `0..15`, while `uri.handle` without a handle
 *   or a matching captured registration throws `Cocoon:Reverse:MissingHandle`.
 *   `decorations.provide` with no valid URI throws
 *   `Cocoon:Reverse:MissingUri:decorations.provide`, and if every probed
 *   provider fails it throws `Cocoon:Reverse:DecorationsFailed:...` instead of
 *   answering `{}`.
 * - Decoration change notifications (`MainThreadDecorationsShape.$onDidChange`)
 *   are not pushed to Sky by this table: Mountain's GenericRequest
 *   `Providers::DecorationsChanged` forwards them as
 *   `sky://decorations/changed` with `{ handle, resources }`, and Sky's
 *   `InstallTasksAndDecorations` fires its decoration provider's `onDidChange`
 *   from that channel (file/SCM/document events remain a fallback refresh),
 *   after which `decorations.provide` re-queries the ext host.
 * - `test.poll` returns raw serialized diff ops from `publishDiff`; the Sky
 *   bridge owns reviving them for `ITestService.publishDiff`.
 * - `test.startContinuousRun` holds the reverse request open with the
 *   per-request cancellation token: the ext-host method waits for that token,
 *   and Mountain's `CancelOperation` (or the `cocoon:request` 30 s timeout)
 *   cancels the ext-host continuous run and settles the request with the
 *   ext-host's per-request result envelope. Sky's `startContinuousRun` adapter
 *   does not yet keep its own workbench token linked to this request.
 * - Webview message buffers must be base64 (or byte arrays) on the wire; Sky's
 *   `InstallWebView` and Mountain's `WebviewProvider` senders must encode
 *   `ArrayBuffer` payloads as base64 and consume the base64 `buffers` field on
 *   the extension-to-webview `$postMessage` path. Empty buffer lists stay
 *   `{ value: [] }`.
 * - `CancellationTokenStub` resolves the per-request token installed by
 *   `DispatchRequest` (an `AsyncLocalStorage` scope created by `Server` for
 *   each incoming Mountain request). The vanilla `RPCProtocol` recognizes it
 *   as a `CancellationToken`, upgrades it to a real `CancellationTokenSource`
 *   token on the ext-host side, and sends an RPC cancel message when
 *   `CancelOperation` fires that request. A token passed in a non-final
 *   argument position (e.g. `tree.handleDrop`) is still serialized as a plain
 *   `{ isCancellationRequested: false }` object, matching vanilla.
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
 * - `$onWillRunFileOperation` (wave 6) forwards text-edit participants only:
 *   file-operation edits (`oldResource`/`newResource`) in a participant
 *   `WorkspaceEdit` are dropped because Mountain's `ApplyWorkSpaceEdit`
 *   accepts text edits only. The route has no per-request cancellation token
 *   (the ext host timeout is carried in the `timeout` argument), and
 *   `$onDidChangePassword` requires a non-empty `extensionId` plus a string
 *   `key` or answers `Cocoon:Reverse:MissingSecretIdentity`.
 * - `ExtHostCustomEditors$resolveCustomEditor` accepts the vanilla
 *   `(resource, handle, viewType, initData, position, token)` order and
 *   Mountain's legacy `[resource, viewType, handle]` order; the legacy order
 *   synthesizes empty `contentOptions`/`options`, a `0` editor position and a
 *   title-less panel. The custom-editor reverse routes pass the per-request
 *   token in final position, so `CancelOperation` cancels those ext-host
 *   calls.
 * - Language-feature coverage is the `$provide*`/`$prepare*` set in Mountain's
 *   `Provide_Method` table plus `$resolveRenameLocation`,
 *   `$provideFileDecoration`, `$prepareCallHierarchy` /
 *   `$prepareTypeHierarchy` and their `*Items` aliases. Current Mountain sends
 *   the direction-specific hierarchy methods
 *   (`$provideCallHierarchyIncomingCalls` /
 *   `$provideCallHierarchyOutgoingCalls` /
 *   `$provideTypeHierarchySupertypes` / `$provideTypeHierarchySubtypes`); the
 *   ambiguous `$provideCallHierarchy` / `$provideTypeHierarchy` names stay
 *   unmapped. `$providePasteEdits`, `$prepareDocumentPaste`,
 *   `$provideDocumentOnDropEdits`, `$provideMultiDocumentHighlights`,
 *   `$provideDocumentRangesFormattingEdits`, `$provideColorPresentations`,
 *   `$provideStructuralDiff` and `$provideNewSymbolNames` are mapped for the
 *   newer Mountain provider families. The paste/drop routes accept either the
 *   vanilla `[handle, requestId, resource, ...]` shape or a legacy
 *   handle/resource-only shape and default `requestId` to `0`.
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
 *   collection. Mountain marks markers reported through `MainThreadDiagnostics`
 *   `changeMany` with `origin: "extHost0"` (the single shared ext host) and
 *   omits those markers from the mirror fan-out, mirroring vanilla
 *   `MainThreadDiagnostics`'s origin filter, so a reporting extension's own
 *   collection and the mirror do not both hold the same markers.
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
 * - Document metadata routes (`$acceptModelLanguageChanged`,
 *   `$acceptDirtyStateChanged`, `$acceptReadonlyStateChanged`,
 *   `$acceptEncodingChanged` and their `ExtHostDocuments$*` aliases) require
 *   the URI to be present in the `State.EditorFlow` document mirror opened by
 *   `$acceptModelAdded`; an unknown URI answers
 *   `Cocoon:Reverse:UnknownDocument:<method>` without calling the ext host.
 *   They update the mirror's `LanguageId` / `IsDirty` / `IsReadonly`; the
 *   mirror has no encoding field, so `$acceptEncodingChanged` updates only the
 *   ext host. A language change relies on the ext host's internal remove+add
 *   inside `$acceptModelLanguageChanged`; the mirror keeps the same document
 *   entry (same lines and identity).
 * - Language-feature routes receive Mountain's `Wire::Position`/`Wire::Range`
 *   one-based wire output and only rewrite key spellings; the ext host's
 *   `IPosition`/`IRange` converters then subtract 1. A legacy caller that still
 *   sends zero-based `{ line, character }` values is off by one.
 * - `$provideFileDecoration` accepts one URI (`[handle, uri]`) or several
 *   (`[handle, uri, ...]`, `[handle, [uri, ...]]` or `{ uris }`). One URI keeps
 *   the historical unwrapped `FileDecoration` reply; several URIs are batched
 *   as `{ id: "0", uri }, { id: "1", uri }, ...` and answered with an ordered
 *   array where a missing decoration is `null`.
 * - `tree.handleDrop` carries its cancellation token before the trailing
 *   optional arguments, so the vanilla RPC protocol does not upgrade the
 *   per-request token to a real token; it reaches the ext host as a plain
 *   `{ isCancellationRequested: false }` object (the same non-final position
 *   the ext host's own main-thread caller uses).
 * - Tree drop-file bytes are not resolved here: `Relay.ts` maps
 *   `MainThreadTreeViewsShape/$resolveDropFileData` to
 *   `$tree:resolveDropFileData`; Mountain's `TreeView` effect forwards it to
 *   Sky on `sky://tree-view/resolveDropFileData`, Sky's `Bridge.ts` answers
 *   `{ buffer: base64 }` (or `null` when the request, view or file is unknown)
 *   from its per-request `asFile()` cache, and `Relay.ts` revives that reply
 *   into a vanilla `VSBuffer` for the ext host.
 * - State is per dispatcher (per ext-host connection); a new `CreateReverse`
 *   forgets pending view state, the cached configuration and its
 *   signature/initialized mirror, the workspace, the mirrored document lines,
 *   the editor/tab mirror (`State.EditorFlow`), the terminal mirror
 *   (`State.Terminals`: opened ids, lifecycle phases, cached default
 *   profiles), the task mirror (`State.Tasks`: providers, fetched tasks,
 *   executions), the webview mirror (`State.Webviews`: panels/views, state,
 *   message counts) and the quick-input mirror (`State.QuickInput`: sessions
 *   and resolved requests). Relay's process-wide provider/quick-input capture
 *   remains the fallback for handles the dispatcher has not seen yet.
 * - Task provider handles are captured process-wide by `Protocol/Relay`
 *   (`TaskProviderEntries`) and are not reset by a new `CreateReverse`; the
 *   Mountain `FeatureState::Tasks` registry is the authoritative list and the
 *   Relay capture fills in handles a payload omitted.
 * - A task started through the reverse `executeTask` route passes
 *   `terminalId` `0` unless the payload supplies one; vanilla custom-execution
 *   tasks attach their PTY to that terminal id. The custom-execution callback
 *   itself is driven by the ext host's `$onDidStartTask`, and the reverse
 *   route does not await the task's completion. The reverse flow has no OS pid
 *   for extension/custom tasks, so `$onDidStartTaskProcess` carries the
 *   payload's `processId`/`pid` or `0`; a provider without `resolveTask` falls
 *   back to the supplied task DTO.
 * - `fetchTasks` throws `Cocoon:Reverse:TaskProviderFailed:fetchTasks:<detail>`
 *   when a selected provider failed and no task was collected (including the
 *   case where every provider failed); it returns `[]` only when no provider is
 *   registered, no selected provider failed, or a provider answered with an
 *   empty list. A filter with a `type` that matches no provider returns `[]`.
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
 * - `$acceptTerminalOpened` forwards `extHostTerminalId` and the
 *   `shellLaunchConfigDto` fields (`executable`, `args`, `cwd`, `env`,
 *   `hideFromUser`, `titleTemplate`) when present, so an extension-owned
 *   `ExtHostTerminal` resolves its numeric id instead of being duplicated.
 *   Mountain now injects `extHostTerminalId` from the ext host's
 *   `[extHostTerminalId, launchConfig]` payload
 *   (`Track::Effect::CreateEffectForRequest::Terminal`) and `TerminalProvider`
 *   emits it in `$acceptTerminalOpened`; a `localPty:createProcess` follow-up
 *   for the same ext host terminal reuses the existing host id.
 * - `$acceptDefaultProfile` stores the last accepted default and automation
 *   profiles on the mirror and forwards them; ordering (profile before terminal
 *   creation) remains the sender's responsibility because the ext host has no
 *   event to replay an earlier terminal creation.
 * - Extension pseudoterminal input/resize/shutdown stay on Mountain's
 *   extension-terminal registry inside `TerminalProvider` (no native PTY is
 *   spawned): `localPty:input`/`localPty:resize`/`localPty:dispose` reach
 *   `$acceptProcessInput`/`$acceptProcessResize` + `$acceptTerminalDimensions`/
 *   `$acceptProcessShutdown` + `$acceptTerminalClosed` + `$closeTerminal`.
 *   Native PTYs keep the native path. Selection is sent by the Sky bridge
 *   (`onAnyInstanceSelectionChange`); title/shell-type by `TerminalRouter`
 *   (`localPty:updateProperty`) and the Sky bridge for custom-PTY instances.
 *   Workbench instances using a `customPtyImplementation` get input/resize from
 *   the Sky bridge and output written directly to `instance.xterm.raw` (with a
 *   pre-ready output buffer); `localPty`-backed instances use the existing
 *   channel path. The Sky bridge also creates the workbench instance for an
 *   extension terminal announced on `sky://terminal/create`
 *   (`__CEL_SERVICES__.Terminal.createTerminal` with `extHostTerminalId` and a
 *   `customPtyImplementation` for extension PTYs) because the workbench
 *   `MainThreadTerminalService` is an ext-host shim with dead RPC.
 * - Additional terminal senders wired in wave 4: the Sky bridge sends
 *   `$shellExecutionData` for data between OSC 633 `C` and `D`,
 *   `$shellEnvChange` from `EnvJson`/`EnvSingle*` sequences (Sky sets
 *   `isTrusted` from the per-terminal `shellIntegrationNonce` Mountain passes
 *   as `VSCODE_NONCE`: `true` only when the sequence nonce matches, otherwise
 *   `false`; the nonce is stripped from the env pairs),
 *   `$acceptProcessShutdown`, and
 *   `$acceptProcessRequestCwd`/`$acceptProcessRequestInitialCwd` from the
 *   custom-PTY child process. Mountain sends `$initEnvironmentVariableCollections`
 *   from its `TerminalEnvironmentCollection` snapshot before
 *   `$acceptDefaultProfile`, and `$setEnvironmentVariableCollection` mirrors
 *   ext-host collections into that registry. `$provideLinks`, `$activateLink`,
 *   `$provideTerminalCompletions`, `$provideTerminalQuickFixes`,
 *   `$createContributedProfileTerminal`, `$acceptProcessAckDataEvent` and
 *   `$acceptProcessRequestLatency` have no Land sender yet: the workbench
 *   link/completion/quick-fix/profile services are not exposed on
 *   `__CEL_SERVICES__`, and the last two have no workbench caller at all.
 * - Provider-scheme `$watch`/`$unwatch` are routed by Mountain through
 *   `Environment::FileSystemProvider::Bridge::Watch`/`Unwatch` (`fs.watch` /
 *   `fs.unwatch`) with a stable numeric session mapped from the ext-host f64
 *   session; `file:` watches stay local. A correlated provider watch receives
 *   `$onFileEvent` with the original ext-host session from
 *   `MainThreadFileSystemShape.$onFileSystemChange`, while uncorrelated
 *   provider changes surface through `sky://vfs/fileChange`.
 * - Static reverse audit: `Test/Protocol/ReverseAudit.test.ts` collects the
 *   reverse table keys/targets, compiled Rest `mainThread*.js` proxy callers
 *   and Mountain `cocoon-main` senders and classifies every method as
 *   Mapped / LegacyAlias / Allowlisted(reason); an unclassified method fails
 *   the audit. `LegacyAliasGroups` lists the legacy reverse keys,
 *   `WorkbenchOnlyReasons` explains unmapped workbench callbacks by caller
 *   file, `IntentionalUnmappedSenders`/`TierChannelPrefixes` hold the
 *   divergence witnesses, and `DynamicSenderReasons` lists Rust files whose
 *   method expression is not a literal. `$provideInlineEdits` and
 *   `$provideMappedEdits` are retired: Mountain's
 *   `Environment/LanguageFeatureProvider` refuses both provider kinds with
 *   `NotImplemented` (the compiled Rest ext host has no vanilla
 *   `ExtHostLanguageFeatures` methods for them; mapped edits use
 *   `ExtHostCodeMapper.$mapCode`), so neither method is a reverse table key
 *   nor an audit allowlist entry. The audit reads the compiled Rest output
 *   and Rust source statically, without RPC or an extension host.
 * - Wave 14 adds no reverse route keys: the tables stay at 347 notifications,
 *   341 requests and 684 distinct keys, and `ReverseAudit` keeps 15 files /
 *   77 methods in `WorkbenchOnlyFileMethods`. `url:openExternal` stays the
 *   URI-opener route; Mountain's `WindowUI` routes external `env.openExternal`
 *   schemes (`http`, `https`, `mailto`, `ftp`, `ftps`, `tel`, `callto`, `sms`,
 *   `ssh`, `slack`, `teams`, `zoommtg`, `x-github-client`, `github-windows`,
 *   `vsls`) straight to `NativeHost/OpenExternal` without a Sky UI request,
 *   while `file`/`untitled` open through `sky://editor/openDocument` and Sky's
 *   `EditorOpenDocument` (`_workbench.open`, with the `vscode.open` fallback
 *   passing the view column as its second argument). `showTextDocument`
 *   replies are mapped by `Protocol/Relay` to the ext-host editor id
 *   (`land-editor-<n>`), with a `{ success: false }`, `null` or explicit error
 *   reply resolving `undefined`; the typed gRPC `Window/ShowTextDocument`
 *   forwards `Request.preserve_focus`/`Request.view_column`. Message actions
 *   keep their offered order, and Mountain returns the selected action's
 *   numeric `handle` (or its index) or `null` when dismissed. Breakpoint
 *   changes fan back as `$onDidChangeBreakpoints` with `{ added, changed: [],
 *   removed }`; Sky's `removeBreakpoints` matches by preserved id, then by URI
 *   plus 1-based line and 0-based column (function name/condition and data
 *   id/label for the other kinds). Notebook cell status-bar `cacheId`s are
 *   released through `ExtHostNotebook$releaseNotebookCellStatusBarItems`.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { AsyncLocalStorage } from "node:async_hooks";

import { GrpcError, GrpcStatus } from "./Server.js";

import {
	NormalizeConfigurationData,
	NormalizeExtension,
	NormalizeUri,
	ReadInitDataFile,
} from "./InitData.js";

import {
	DecorationProviderEntries,
	RegisterShowTextDocumentResolver,
	ResolveQuickInputInput,
	ResolveQuickInputShow,
	TaskProviderEntries,
	UriHandlerEntries,
	WaitForQuickInputEvents,
	WaitForTestEvents,
} from "./Relay.js";

import { ResolveOut } from "./Rest.js";

import {
	BuildEditorFlowRoutes,
	CreateEditorFlowState,
	ResolveEditorIdForUri,
} from "./EditorFlow.js";

import {
	CreateSerializableBuffers,
	NormalizeBufferList,
	SendExtensionHostTerminate,
} from "./ReverseDefaults.js";

// `$tryShowTextDocument` replies must carry the ext-host editor id that
// `ExtHostDocumentsAndEditors.getEditor(id)` knows. `Protocol/Relay` cannot
// import `EditorFlow` directly (the `Server` module imports Relay), so it
// exposes a resolver hook and this module wires in the live editor mirror.
RegisterShowTextDocumentResolver(ResolveEditorIdForUri);

/**
 * Per-request cancellation token handed to the ext-host RPC calls made by one
 * reverse route. `Server` creates one per incoming Mountain request and fires
 * it when `CancelOperation` names that request; the route's proxy calls read
 * it through the `AsyncLocalStorage` scope installed by `DispatchRequest`.
 */
export interface ReverseCancellationToken {

	readonly isCancellationRequested: boolean;

	onCancellationRequested(
		Listener: () => void,
	): { dispose(): void };
}

/** Request-scoped cancellation token for the currently running reverse route. */
const RequestCancellation = new AsyncLocalStorage<ReverseCancellationToken>();

/**
 * Cancellation token accepted by the vanilla `RPCProtocol`: its
 * `isCancellationRequested`/`onCancellationRequested` view resolves the
 * per-request token installed by `DispatchRequest`, so the ext-host-side
 * `RPCProtocol` recognizes it as a `CancellationToken`, upgrades it to a real
 * `CancellationTokenSource` token, and forwards `CancelOperation` as an RPC
 * cancel message for that call. Outside a request scope (notifications, tests
 * calling a route directly) it behaves like an uncancelled token.
 */
export const CancellationTokenStub = Object.freeze({
	get isCancellationRequested(): boolean {
		return RequestCancellation.getStore()?.isCancellationRequested ?? false;
	},

	onCancellationRequested: (Listener: () => void) => {
		const Token = RequestCancellation.getStore();

		return Token
			? Token.onCancellationRequested(Listener)
			: { dispose: () => {} };
	},
});

/** Per-dispatcher reverse state (views, documents, editors/tabs, terminals, tasks, webviews, quick input). */
export interface ReverseState {

	readonly RPC: any;

	readonly ExtHostContext: any;

	/** Handles whose `$resolveWebviewView` call has succeeded. */
	readonly ResolvedViews: Set<string>;

	/** Visibility notifications that arrived before the view resolved. */
	readonly PendingVisibility: Map<string, boolean>;

	/** Dispose notifications that arrived before the view resolved. */
	readonly PendingDispose: Set<string>;

	/** Per-dispatcher terminal mirror (ids, lifecycle phases, profiles). */
	readonly Terminals: ReverseTerminalMirror;

	/** Per-dispatcher task mirror (providers, fetched tasks, executions). */
	readonly Tasks: ReverseTaskMirror;

	/** Per-dispatcher webview mirror (panels, views and their state). */
	readonly Webviews: ReverseWebviewMirror;

	/** Per-dispatcher quick-input mirror (sessions and resolved requests). */
	readonly QuickInput: ReverseQuickInputMirror;

	/** Per-dispatcher editor/tab mirror (`Protocol/EditorFlow`). */
	readonly EditorFlow: ReturnType<typeof CreateEditorFlowState>;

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

/**
 * Per-dispatcher configuration state mirror. State machine: Uninitialized ->
 * Initialized (`$initializeConfiguration`) -> ConfigurationChanged (each
 * accepted full snapshot); `Signature` suppresses duplicate senders.
 */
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

	const PreviousSignature = Mirror.Signature;

	const PreviousConfiguration = State.Configuration;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	try {
		const Configuration = ProxyOf(State, "ExtHostConfiguration");

		await Configuration.$acceptConfigurationChanged(Data, Change);
	} catch (Failure: unknown) {
		Mirror.Signature = PreviousSignature;

		State.Configuration = PreviousConfiguration;

		throw Failure;
	}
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

	const PreviousInitialized = Mirror.Initialized;

	const PreviousSignature = Mirror.Signature;

	const PreviousConfiguration = State.Configuration;

	Mirror.Initialized = true;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	try {
		const Configuration = ProxyOf(State, "ExtHostConfiguration");

		await Configuration.$initializeConfiguration(Data);
	} catch (Failure: unknown) {
		Mirror.Initialized = PreviousInitialized;

		Mirror.Signature = PreviousSignature;

		State.Configuration = PreviousConfiguration;

		throw Failure;
	}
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

	const IconStringOf = (Raw: any): string => {
		if (typeof Raw === "string") return Raw;

		if (Raw && typeof Raw === "object") {
			if (typeof Raw.id === "string") return Raw.id;
			if (typeof Raw.external === "string") return Raw.external;
			if (typeof Raw.path === "string") return Raw.path;
		}

		return "";
	};

	// A vanilla TreeItem icon may be a string, a ThemeIcon (`{ id }`), a URI
	// component object, or a `{ light, dark }` pair. Preserve both halves of
	// the pair instead of flattening it to one variant: `icon` carries the
	// light half and `iconDark` the dark half for Sky's ToTreeItem.
	const IconPair =
		Item.icon &&
		typeof Item.icon === "object" &&
		!Array.isArray(Item.icon) &&
		("light" in Item.icon || "dark" in Item.icon)
			? Item.icon
			: undefined;

	let Icon = IconStringOf(IconPair ? IconPair.light : Item.icon);

	if (Icon.length === 0) {
		Icon = IconStringOf(Item.themeIcon);
	}

	const IconDark = IconStringOf(Item.iconDark ?? IconPair?.dark);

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

		iconDark: IconDark.length > 0 ? IconDark : undefined,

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

			NoteWebviewDisposed(State, Handle, HasViewId(Payload));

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

	"webview.message": {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "webview.message"),

		Shape: "ExtHostWebviews",
	},

	"webview.viewState": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)

				? "$onDidChangeWebviewViewVisibility"
				: "$onDidChangeWebviewPanelViewStates",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.viewState");

			const Visible = Boolean(Payload?.visible);

			NoteWebviewViewState(State, Handle, {
				Active: Boolean(Payload?.active),

				Kind: HasViewId(Payload) ? "view" : "panel",

				Position: PanelPosition(Payload),

				ViewId: HasViewId(Payload)
					? String(Payload?.viewId ?? Payload?.viewType ?? "")
					: undefined,

				Visible,
			});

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

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(Payload, "quickInput.onDidAccept");

			QuickInputSessionOf(State, SessionId).Hidden = true;

			QuickInputSessionOf(State, SessionId).Visible = false;

			return [SessionId];
		},
	),

	"quickInput.onDidChangeValue": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeValue",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeValue",
			);

			const Value = QuickInputValueOf(Payload);

			QuickInputSessionOf(State, SessionId).Value = Value;

			return [SessionId, Value];
		},
	),

	"quickInput.onDidHide": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidHide",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(Payload, "quickInput.onDidHide");

			QuickInputSessionOf(State, SessionId).Hidden = true;

			QuickInputSessionOf(State, SessionId).Visible = false;

			return [SessionId];
		},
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

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeActive",
			);

			const Handles = QuickInputHandlesOf(Payload);

			QuickInputSessionOf(State, SessionId).ActiveHandles = Handles;

			return [SessionId, Handles];
		},
	),

	"quickInput.onDidChangeSelection": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeSelection",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeSelection",
			);

			const Handles = QuickInputHandlesOf(Payload);

			QuickInputSessionOf(State, SessionId).SelectedHandles =
				Handles;

			return [SessionId, Handles];
		},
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

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "$onDidReceiveMessage"),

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

/** Extracts every URI from a `$provideFileDecoration` argument list. */
function DecorationResourcesOf(Args: any[], Method: string): any[] {

	const Resources: any[] = [];

	const Add = (Value: any): void => {
		if (Array.isArray(Value)) {
			for (const Each of Value) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else if (
			Value &&
			typeof Value === "object" &&
			Array.isArray(Value.uris)
		) {
			for (const Each of Value.uris) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else {
			Resources.push(UriOf({ uri: Value }, Method));
		}
	};

	Add(Args[1]);

	for (let Index = 2; Index < Args.length; Index += 1) {
		const Raw = Args[Index];

		if (Array.isArray(Raw)) {
			for (const Each of Raw) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else if (
			Raw &&
			typeof Raw === "object" &&
			Array.isArray(Raw.uris)
		) {
			for (const Each of Raw.uris) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else if (
			Raw !== undefined &&
			Raw !== null &&
			(typeof Raw === "string" ||
				(typeof Raw === "object" &&
					(Raw.scheme !== undefined ||
						Raw.external !== undefined ||
						Raw.$mid !== undefined ||
						Raw.fsPath !== undefined ||
						Raw.path !== undefined)))
		) {
			Resources.push(UriOf({ uri: Raw }, Method));
		}
	}

	return Resources;
}

/** Unwraps the single or batched `DecorationReply` tuples into `FileDecoration` shapes. */
function DecorationResultOf(Result: any, Args?: any[]): any {

	if (!Result || typeof Result !== "object") return undefined;

	const Unwrap = (Entry: any) =>
		Array.isArray(Entry)
			? {
					badge: Entry[2],

					color: Entry[3],

					propagate: Entry[0],

					tooltip: Entry[1],
				}
			: null;

	const Count = Array.isArray(Args)
		? DecorationResourcesOf(Args, "$provideFileDecoration").length
		: 1;

	if (Count <= 1) {
		const Entry = Result["0"] ?? Result[0];

		return Array.isArray(Entry) ? Unwrap(Entry) : undefined;
	}

	const Out: any[] = [];

	for (let Index = 0; Index < Count; Index += 1) {
		const Entry = Result[String(Index)] ?? Result[Index];

		Out.push(Array.isArray(Entry) ? Unwrap(Entry) : null);
	}

	return Out;
}

/** One language-feature reverse route: proxy method, shape and argument builder. */
interface LanguageFeatureRoute {

	readonly Shape?: string;

	readonly Proxy: string;

	readonly Build: (Args: any[], Method: string) => unknown[];

	readonly Finish?: (Result: any, Args?: any[]) => any;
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
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Resources = DecorationResourcesOf(Args, Method);

			return [
				Handle,

				Resources.map((Resource: any, Index: number) => ({
					id: String(Index),

					uri: Resource,
				})),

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

	"$prepareDocumentPaste": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				Args[3] ?? { items: [] },

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareDocumentPaste",
	},

	"$provideColorPresentations": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguageContextOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideColorPresentations",
	},

	"$provideDocumentRangesFormattingEdits": {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentRangesFormattingEdits",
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

				return Spec.Finish ? Spec.Finish(Result, Args) : Result;
			},

			Shape,
		};
	}

	return Out;
}

/**
 * Builds the search-provider and tunnel reverse request routes.
 *
 * Mountain's `WorkspaceProvider::InvokeFileSearchProvider` /
 * `InvokeTextSearchProvider` send `search.provideFileSearchResults` /
 * `search.provideTextSearchResults` with `{ handle, session, query }`; the
 * vanilla `ExtHostSearch` methods stream matches back through the
 * `MainThreadSearchShape` relay (`$handleFileMatch`/`$handleTextMatch`), so the
 * route returns the completion stats only. `search.clearCache` maps to
 * `ExtHostSearch.$clearCache`; this VS Code build has no `$endFileSearch` /
 * `$endTextSearch` methods, so search lifetime ends when the `$provide*`
 * promise settles and cached sessions are cancelled through `$clearCache`.
 *
 * `tunnel.forwardPort` maps to `ExtHostTunnelService.$forwardPort`, letting
 * Mountain open a tunnel on demand for `env.asExternalUri` on a remote loopback
 * URI when an extension tunnel provider is registered.
 */
function SearchRequests(): Record<string, ReverseRoute> {
	const Routes: Record<string, ReverseRoute> = {};

	/** Extracts one named or positional payload field. */
	const FieldOf = (Payload: any, Name: string, Index: number): any => {
		if (
			Payload &&
			typeof Payload === "object" &&
			!Array.isArray(Payload) &&
			Payload[Name] !== undefined
		) {
			return Payload[Name];
		}

		if (Array.isArray(Payload)) return Payload[Index];

		return undefined;
	};

	/** Requires a finite numeric provider handle. */
	const SearchHandleOf = (Payload: any, Method: string): number => {
		const Raw = FieldOf(Payload, "handle", 0);

		const Handle = typeof Raw === "string" ? Number(Raw) : Raw;

		if (typeof Handle !== "number" || !Number.isFinite(Handle)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchHandle:${Method}`,
			);
		}

		return Handle;
	};

	/** Requires the session id the ext host echoes in result batches. */
	const SearchSessionOf = (
		Payload: any,
		Method: string,
	): number | string => {
		const Session = FieldOf(Payload, "session", 1);

		if (
			(typeof Session !== "number" || !Number.isFinite(Session)) &&
			(typeof Session !== "string" || Session.length === 0)
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchSession:${Method}`,
			);
		}

		return Session;
	};

	/** Requires the raw query object the vanilla `reviveQuery` expects. */
	const SearchQueryOf = (Payload: any, Method: string): any => {
		const Query = FieldOf(Payload, "query", 2);

		if (!Query || typeof Query !== "object" || Array.isArray(Query)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchQuery:${Method}`,
			);
		}

		return Query;
	};

	const AddProvider = (
		Method: string,
		Alias: string,
		Proxy: string,
	): void => {
		const Route: ReverseRoute = {
			Kind: "Request",

			Proxy,

			Run: async (Payload: any, State: ReverseState) => {
				const Search = ProxyOf(State, "ExtHostSearch");

				const Handle = SearchHandleOf(Payload, Method);

				const Session = SearchSessionOf(Payload, Method);

				const Query = SearchQueryOf(Payload, Method);

				return Search[Proxy](
					Handle,

					Session,

					Query,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostSearch",
		};

		Routes[Method] = Route;

		Routes[Alias] = Route;
	};

	AddProvider(
		"search.provideFileSearchResults",

		"$provideFileSearchResults",

		"$provideFileSearchResults",
	);

	AddProvider(
		"search.provideTextSearchResults",

		"$provideTextSearchResults",

		"$provideTextSearchResults",
	);

	AddProvider(
		"search.provideAITextSearchResults",

		"$provideAITextSearchResults",

		"$provideAITextSearchResults",
	);

	// `$clearCache(cacheKey)` cancels a cached file-search session on the ext
	// host; no search operation is started.
	const ClearCache: ReverseRoute = {
		Kind: "Request",

		Proxy: "$clearCache",

		Run: async (Payload: any, State: ReverseState) => {
			const CacheKey = FieldOf(Payload, "cacheKey", 0);

			if (typeof CacheKey !== "string" || CacheKey.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingCacheKey:search.clearCache",
				);
			}

			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$clearCache(CacheKey);
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.clearCache"] = ClearCache;

	Routes["$clearCache"] = ClearCache;

	// `$getAIName(handle)` answers the display name of an AI text-search
	// provider, or `undefined` when the handle is not an AI provider.
	const GetAIName: ReverseRoute = {
		Kind: "Request",

		Proxy: "$getAIName",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SearchHandleOf(Payload, "search.getAIName");

			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$getAIName(Handle);
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.getAIName"] = GetAIName;

	Routes["$getAIName"] = GetAIName;

	// `$enableExtensionHostSearch()` is the vanilla MainThreadSearch
	// handshake; acknowledge it for callers that mirror that call.
	const EnableSearch: ReverseRoute = {
		Kind: "Request",

		Proxy: "$enableExtensionHostSearch",

		Run: async (_Payload: any, State: ReverseState) => {
			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$enableExtensionHostSearch();
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.enableExtensionHostSearch"] = EnableSearch;

	Routes["$enableExtensionHostSearch"] = EnableSearch;

	// `$forwardPort(tunnelOptions, tunnelCreationOptions)` asks the extension
	// tunnel provider to open (or reuse) a tunnel for the remote address. The
	// reply is the ext host's tunnel DTO (`{ remoteAddress, localAddress,
	// public, privacy, protocol }`), a provider error string, or `undefined`.
	const ForwardPort: ReverseRoute = {
		Kind: "Request",

		Proxy: "$forwardPort",

		Run: async (Payload: any, State: ReverseState) => {
			const TunnelOptions = FieldOf(Payload, "tunnelOptions", 0) ?? {};

			const CreationOptions = FieldOf(
				Payload,

				"tunnelCreationOptions",

				1,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$forwardPort(TunnelOptions, CreationOptions);
		},

		Shape: "ExtHostTunnelService",
	};

	Routes["tunnel.forwardPort"] = ForwardPort;

	Routes["ExtHostTunnelService$forwardPort"] = ForwardPort;

	return Routes;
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

			NoteWebviewResolved(State, {
				Handle,

				Kind: "view",

				Position: 0,

				State: StateValue,

				Title,

				ViewId,
			});

			const Key = String(Handle);

			State.ResolvedViews.add(Key);

			if (State.PendingDispose.delete(Key)) {
				State.PendingVisibility.delete(Key);

				await Views.$disposeWebviewView(Handle);

				NoteWebviewDisposed(State, Handle, true);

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

	// Secondary SCM quick-diff provider (`SourceControl.secondaryQuickDiffProvider`)
	// and contributed quick-diff providers (`workspace.registerQuickDiffProvider`)
	// live in two different ext-host namespaces. Sky calls these wire names; the
	// vanilla `ExtHostSCM$*` / `ExtHostQuickDiff$*` spellings are accepted too.
	"scm.provideSecondaryOriginalResource": {
		Kind: "Request",

		Proxy: "$provideSecondaryOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideSecondaryOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideSecondaryOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"ExtHostSCM$provideSecondaryOriginalResource": {
		Kind: "Request",

		Proxy: "$provideSecondaryOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostSCM$provideSecondaryOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideSecondaryOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"ExtHostSCM$provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostSCM$provideOriginalResource";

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

	"quickDiff.provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "quickDiff.provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			return QuickDiff.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostQuickDiff",
	},

	"ExtHostQuickDiff$provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostQuickDiff$provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			return QuickDiff.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostQuickDiff",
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

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType: ViewTypeRaw,
			});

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

			if (Requests.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:decorations.provide",
				);
			}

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

			let Succeeded = 0;

			let FirstFailure: unknown;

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

						Succeeded += 1;
					} catch (Failure: unknown) {
						/* skip a provider that unregistered or failed */
						if (FirstFailure === undefined) {
							FirstFailure = Failure;
						}
					}
				}),
			);

			if (Succeeded === 0 && FirstFailure !== undefined) {
				const Detail =
					FirstFailure instanceof Error
						? FirstFailure.message
						: String(FirstFailure);

				throw new GrpcError(
					GrpcStatus.Internal,

					`Cocoon:Reverse:DecorationsFailed:decorations.provide:${Detail}`,
				);
			}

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
			// token fires. Hold the reverse request open with the per-request
			// token so Mountain's `CancelOperation` cancels the ext-host
			// continuous run and releases this route with the ext host's
			// per-request result envelope.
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

		Run: async (Payload: any, State: ReverseState) => {
			const Instance = SessionIdOf(Payload, "quickInput.resolveShow");

			const Result = Object.prototype.hasOwnProperty.call(
				Payload ?? {},
				"result",
			)
				? Payload.result
				: (Payload?.value ?? null);

			const Resolved = ResolveQuickInputShow(Instance, Result ?? null);

			if (Resolved) {
				State.QuickInput.ResolvedShows += 1;

				const Session = QuickInputSessionOf(State, Instance);

				Session.Visible = false;

				Session.Hidden = true;
			}

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.resolveInput": {
		Kind: "Request",

		Proxy: "$resolveInput",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId = SessionIdOf(Payload, "quickInput.resolveInput");

			const Raw = Object.prototype.hasOwnProperty.call(
				Payload ?? {},
				"value",
			)
				? Payload.value
				: Payload?.result;

			const Resolved = ResolveQuickInputInput(
				RequestId,

				Raw === null ? undefined : Raw,
			);

			if (Resolved) State.QuickInput.ResolvedInputs += 1;

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.validate": CallRoute(
		"Request",

		"ExtHostQuickOpen",

		"$validateInput",

		(Payload: any, State: ReverseState) => {
			State.QuickInput.Validations += 1;

			return [QuickInputValueOf(Payload)];
		},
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

			const Result = await Panels.$deserializeWebviewPanel(
				Handle,

				ViewType,

				InitData,

				Position,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType,
			});

			return Result;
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

	// Void ext-host debug methods may also be sent as `cocoon:request` by the
	// workbench; accept them under the vanilla name in this table too.
	"ExtHostDebugService$acceptDebugSessionStarted": {
		Kind: "Request",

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
		Kind: "Request",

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

	"ExtHostDebugService$acceptStackFrameFocus": {
		Kind: "Request",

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

	...SearchRequests(),
};

/** Bound reverse dispatcher for one ext-host RPC connection. */
export interface ReverseDispatcher {

	Request(
		Method: string,
		Parameters: string,
		Token?: ReverseCancellationToken,
	): Promise<string>;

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

		EditorFlow: CreateEditorFlowState(),

		ExtHostContext,

		PendingDispose: new Set<string>(),

		PendingVisibility: new Map<string, boolean>(),

		QuickInput: NewQuickInputMirror(),

		RPC,

		ResolvedViews: new Set<string>(),

		Tasks: NewTaskMirror(),

		Terminals: NewTerminalMirror(),

		Webviews: NewWebviewMirror(),

		Workspace: undefined,

		WorkspaceSeeded: false,
	};
}

/** Dispatches one request; returns the JSON text for `GenericResponse.Result`. */
export async function DispatchRequest(
	State: ReverseState,

	Method: string,

	Parameters: string,

	Token?: ReverseCancellationToken,
): Promise<string> {

	const Route = ReverseRequests[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnmappedRequest:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	const Run = () => Route.Run(Payload, State);

	try {
		const Result = Token
			? await RequestCancellation.run(Token, Run)
			: await Run();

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

		Request: (
			Method: string,
			Parameters: string,
			Token?: ReverseCancellationToken,
		) => DispatchRequest(State, Method, Parameters, Token),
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

/** Creates an empty per-dispatcher terminal mirror. */
function NewTerminalMirror(): ReverseTerminalMirror {

	return {
		AutomationProfile: undefined,

		Closed: new Set<string>(),

		DefaultProfile: undefined,

		Live: new Map<string, string | number>(),

		Phases: new Map<string, ReverseTerminalPhase>(),
	};
}

/** Returns (creating on first use) the terminal mirror for `State`. */
function TerminalMirrorOf(State: ReverseState): ReverseTerminalMirror {

	if (State.Terminals) return State.Terminals;

	let Mirror = TerminalMirrors.get(State);

	if (!Mirror) {
		Mirror = NewTerminalMirror();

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

	const Captured: TaskFlowProviderRef[] = TaskProviderEntries().map((Entry) => ({
		Handle: Entry.Handle,

		Type: Entry.Type,
	}));

	if (Listed.length === 0) return Captured;

	const Merged = new Map<number, TaskFlowProviderRef>();

	for (const Provider of Captured) Merged.set(Provider.Handle, Provider);

	for (const Provider of Listed) Merged.set(Provider.Handle, Provider);

	return [...Merged.values()];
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

	let FirstError: unknown;

	for (const Provider of Selected) {
		try {
			const Result = await ExtHostTask.$provideTasks(
				Provider.Handle,

				ValidTypes,
			);

			Tasks.push(...TaskFlowDtosOf(Result));
		} catch (Failure) {
			if (FirstError === undefined) FirstError = Failure;
		}
	}

	if (FirstError !== undefined && Tasks.length === 0) {
		throw new GrpcError(
			GrpcStatus.Internal,

			`Cocoon:Reverse:TaskProviderFailed:fetchTasks:${TaskFlowFailureText(FirstError)}`,
		);
	}

	NoteTaskDtos(State, Tasks);

	return Tasks;
}

/** Emits the ext-host task start lifecycle for one execution. */
async function TaskFlowStart(
	State: ReverseState,
	Task: any,
	ExecutionId: string,
	StartId: string,
	TerminalId: number,
	ProcessId: number,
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

	NoteTaskExecutionStarted(
		State,
		ExecutionId,
		Task,
		StartId,
		TerminalId,
	);

	// Vanilla MainThreadTask reports ProcessStarted after the task start; the
	// reverse flow has no OS pid for extension/custom tasks, so the payload's
	// processId/pid (or 0) is forwarded. Local spawns keep their real pid path.
	await ExtHostTask.$onDidStartTaskProcess({
		id: ExecutionId,
		processId: ProcessId,
	});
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

	NoteTaskExecutionEnded(State, ExecutionId);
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

			const Dtos = TaskFlowDtosOf(Result);

			NoteTaskDtos(State, Dtos);

			return Dtos;
		}
	}

	const Providers = TaskFlowProvidersOf(Payload);

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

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

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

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

	const ProcessId =
		typeof Options.processId === "number" &&
		Number.isFinite(Options.processId)
			? Options.processId
			: typeof Options.pid === "number" &&
				  Number.isFinite(Options.pid)
				? Options.pid
				: typeof Task.processId === "number" &&
					  Number.isFinite(Task.processId)
					? Task.processId
					: 0;

	let ResolvedTask = Task._id ? Task : { ...Task, _id: ExecutionId };

	if (Provider) {
		try {
			const ExtHostTask = ProxyOf(State, "ExtHostTask");

			const Resolved = await ExtHostTask.$resolveTask(
				Provider.Handle,

				Task,
			);

			if (Resolved && typeof Resolved === "object") {
				ResolvedTask = {
					...Task,
					...Resolved,
					_id: Resolved._id ?? Task._id ?? ExecutionId,
				};

				NoteTaskDtos(State, [ResolvedTask]);
			}
		} catch {
			// A provider without `resolveTask` throws inside the vanilla
			// ExtHostTask; keep the supplied DTO and continue the start.
		}
	}

	const Resolved = ResolvedTask._id
		? ResolvedTask
		: { ...ResolvedTask, _id: ExecutionId };

	await TaskFlowStart(
		State,
		Resolved,
		ExecutionId,
		StartId,
		TerminalId,
		ProcessId,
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

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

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

	if (!KnownId) {
		const Stored = TaskMirrorFindByName(
			State,

			Task?.name ?? Task?.definition?.name,
		);

		if (Stored) {
			const Id = TaskFlowIdOf(Stored);

			if (Id) {
				return { id: Id, task: { ...Task, ...Stored, _id: Id } };
			}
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
			: State.Tasks.Executions.get(ExecutionId)?.StartId;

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

// =========================================================================
// Wave 1/2 defaults (cocoon-defaults-impl, task-26).
//
// Per-dispatcher mirrors for tasks, webviews and quick input; webview
// message buffer forwarding (base64/VSBuffer both ways); the graceful
// extension-host terminate path for `$shutdown` / `extensionHost.close` /
// `extensionHost.reload`; and the vanilla `$onMessage` alias. Appended after
// the EditorFlow registration so existing routes stay untouched.
// =========================================================================

/** Per-dispatcher task mirror (providers, fetched tasks, active executions). */
interface ReverseTaskMirror {

	/** Providers learned from payloads or Relay capture, keyed by handle. */
	readonly Providers: Map<number, { Handle: number; Type: string }>;

	/** Tasks learned from `$provideTasks` replies, keyed by task/execution id. */
	readonly Tasks: Map<string, any>;

	/** Executions started through the reverse task flow. */
	readonly Executions: Map<
		string,
		{
			Task: any;
			StartId: string;
			TerminalId: number;
			Phase: "Started" | "Ended";
		}
	>;

	/** Number of task DTOs captured from provider replies. */
	Fetched: number;
}

/** Creates an empty per-dispatcher task mirror. */
function NewTaskMirror(): ReverseTaskMirror {

	return {
		Executions: new Map(),

		Fetched: 0,

		Providers: new Map(),

		Tasks: new Map(),
	};
}

/** One mirrored webview panel or view. */
interface ReverseWebviewRecord {

	readonly Handle: string | number;

	readonly Kind: "panel" | "view";

	ViewId?: string;

	ViewType?: string;

	Title?: string;

	State?: any;

	Visible: boolean;

	Active: boolean;

	Position: number;

	Disposed: boolean;

	Messages: number;
}

/** Per-dispatcher webview mirror (panels, views and their state). */
interface ReverseWebviewMirror {

	/** Records keyed by `<kind>:<handle>`. */
	readonly Records: Map<string, ReverseWebviewRecord>;

	/** Number of `$resolveWebviewView` / `$deserializeWebviewPanel` accepts. */
	Resolved: number;

	/** Number of distinct handles disposed. */
	Disposed: number;
}

/** Creates an empty per-dispatcher webview mirror. */
function NewWebviewMirror(): ReverseWebviewMirror {

	return {
		Disposed: 0,

		Records: new Map(),

		Resolved: 0,
	};
}

/** One mirrored quick-input session. */
interface ReverseQuickInputSession {

	readonly SessionId: number;

	Visible: boolean;

	Hidden: boolean;

	Value: string;

	ActiveHandles: number[];

	SelectedHandles: number[];
}

/** Per-dispatcher quick-input mirror (sessions and resolved requests). */
interface ReverseQuickInputMirror {

	/** Sessions keyed by numeric session id string. */
	readonly Sessions: Map<string, ReverseQuickInputSession>;

	/** Number of `$show` promises resolved by Sky. */
	ResolvedShows: number;

	/** Number of `$input` promises resolved by Sky. */
	ResolvedInputs: number;

	/** Number of `$validateInput` round trips forwarded. */
	Validations: number;
}

/** Creates an empty per-dispatcher quick-input mirror. */
function NewQuickInputMirror(): ReverseQuickInputMirror {

	return {
		ResolvedInputs: 0,

		ResolvedShows: 0,

		Sessions: new Map(),

		Validations: 0,
	};
}

/** Stable webview mirror key (`<kind>:<handle>`). */
function WebviewKeyOf(Kind: "panel" | "view", Handle: string | number): string {

	return `${Kind}:${String(Handle)}`;
}

/** Returns (creating on first use) the webview record for a handle. */
function EnsureWebviewRecord(
	State: ReverseState,
	Handle: string | number,
	Kind: "panel" | "view",
): ReverseWebviewRecord {

	const Key = WebviewKeyOf(Kind, Handle);

	let Record = State.Webviews.Records.get(Key);

	if (!Record) {
		Record = {
			Active: false,

			Disposed: false,

			Handle,

			Kind,

			Messages: 0,

			Position: 0,

			Visible: false,
		};

		State.Webviews.Records.set(Key, Record);
	}

	return Record;
}

/** Records a resolved view or deserialized panel. */
function NoteWebviewResolved(
	State: ReverseState,
	Input: {
		Handle: string | number;
		Kind: "panel" | "view";
		ViewId?: string;
		ViewType?: string;
		Title?: string;
		State?: any;
		Position?: number;
	},
): void {

	const Record = EnsureWebviewRecord(State, Input.Handle, Input.Kind);

	if (Input.ViewId !== undefined) Record.ViewId = Input.ViewId;

	if (Input.ViewType !== undefined) Record.ViewType = Input.ViewType;

	if (Input.Title !== undefined) Record.Title = Input.Title;

	if (Input.State !== undefined) Record.State = Input.State;

	if (typeof Input.Position === "number") {
		Record.Position = Input.Position;
	}

	Record.Disposed = false;

	State.Webviews.Resolved += 1;
}

/** Records a view-state/visibility update for a panel or view. */
function NoteWebviewViewState(
	State: ReverseState,
	Handle: string | number,
	Input: {
		Kind: "panel" | "view";
		ViewId?: string;
		Visible: boolean;
		Active: boolean;
		Position: number;
	},
): void {

	const Record = EnsureWebviewRecord(State, Handle, Input.Kind);

	Record.Visible = Input.Visible;

	Record.Active = Input.Active;

	Record.Position = Input.Position;

	if (Input.ViewId !== undefined) Record.ViewId = Input.ViewId;
}

/** Marks a panel or view disposed (idempotent). */
function NoteWebviewDisposed(
	State: ReverseState,
	Handle: string | number,
	IsView: boolean,
): void {

	const Record = EnsureWebviewRecord(
		State,

		Handle,

		IsView ? "view" : "panel",
	);

	if (!Record.Disposed) {
		Record.Disposed = true;

		State.Webviews.Disposed += 1;
	}
}

/** Records one delivered webview message on any matching mirror record. */
function NoteWebviewMessage(
	State: ReverseState,
	Handle: string | number,
): void {

	for (const Kind of ["panel", "view"] as const) {
		const Record = State.Webviews.Records.get(
			WebviewKeyOf(Kind, Handle),
		);

		if (Record) Record.Messages += 1;
	}
}

/** Returns (creating on first use) a quick-input session mirror entry. */
function QuickInputSessionOf(
	State: ReverseState,
	SessionId: number,
): ReverseQuickInputSession {

	const Key = String(SessionId);

	let Session = State.QuickInput.Sessions.get(Key);

	if (!Session) {
		Session = {
			ActiveHandles: [],

			Hidden: false,

			SelectedHandles: [],

			SessionId,

			Value: "",

			Visible: true,
		};

		State.QuickInput.Sessions.set(Key, Session);
	}

	return Session;
}

/** Records one task provider learned from a payload or Relay capture. */
function NoteTaskProvider(
	State: ReverseState,
	Provider: TaskFlowProviderRef,
): void {

	State.Tasks.Providers.set(Provider.Handle, {
		Handle: Provider.Handle,

		Type: Provider.Type,
	});
}

/** Records task DTOs captured from provider replies. */
function NoteTaskDtos(State: ReverseState, Tasks: any[]): void {

	for (const Task of Tasks) {
		const Id = TaskFlowIdOf(Task);

		if (Id) State.Tasks.Tasks.set(Id, Task);
	}

	State.Tasks.Fetched += Tasks.length;
}

/** Records one started task execution. */
function NoteTaskExecutionStarted(
	State: ReverseState,
	ExecutionId: string,
	Task: any,
	StartId: string,
	TerminalId: number,
): void {

	State.Tasks.Executions.set(ExecutionId, {
		Phase: "Started",

		StartId,

		Task,

		TerminalId,
	});

	if (Task) State.Tasks.Tasks.set(ExecutionId, Task);
}

/** Marks one task execution ended. */
function NoteTaskExecutionEnded(
	State: ReverseState,
	ExecutionId: string,
): void {

	const Execution = State.Tasks.Executions.get(ExecutionId);

	if (Execution) Execution.Phase = "Ended";
}

/** Finds a mirrored task by its display name. */
function TaskMirrorFindByName(State: ReverseState, Name: unknown): any {

	if (typeof Name !== "string" || Name.length === 0) return undefined;

	for (const Task of State.Tasks.Tasks.values()) {
		const Candidate = Task?.name ?? Task?.definition?.name;

		if (Candidate === Name) return Task;
	}

	return undefined;
}

/**
 * Delivers one webview message to `ExtHostWebviews.$onMessage`.
 *
 * Accepts `{ handle, message, buffers? }`, `[handle, message, buffers?]`, or
 * Sky's `{ message: { message, transfer | arrayBuffers } }` event wrapper.
 * Buffers are base64/number arrays on the wire and become real `VSBuffer`
 * entries inside `SerializableObjectWithBuffers`; an empty buffer list stays
 * `{ value: [] }`.
 */
async function DeliverWebviewMessage(
	Payload: any,
	State: ReverseState,
	Method: string,
): Promise<void> {

	const Handle = Array.isArray(Payload)
		? HandleOf({ handle: Payload[0] }, Method)
		: HandleOf(Payload, Method);

	let RawMessage: any = Array.isArray(Payload)
		? Payload[1]
		: Payload?.message;

	let RawBuffers: any = Array.isArray(Payload)
		? Payload[2]
		: (Payload?.buffers ?? Payload?.buffer);

	if (
		RawMessage &&
		typeof RawMessage === "object" &&
		!Array.isArray(RawMessage)
	) {
		const HasMessage = Object.prototype.hasOwnProperty.call(
			RawMessage,
			"message",
		);

		const HasBuffers =
			Object.prototype.hasOwnProperty.call(RawMessage, "transfer") ||
			Object.prototype.hasOwnProperty.call(RawMessage, "arrayBuffers");

		if (HasMessage && HasBuffers) {
			RawBuffers =
				RawBuffers ?? RawMessage.transfer ?? RawMessage.arrayBuffers;

			RawMessage = RawMessage.message;
		}
	}

	const BytesList = NormalizeBufferList(RawBuffers);

	const Buffers = await CreateSerializableBuffers(BytesList);

	if (Buffers === undefined) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:WebviewBuffers:Unavailable:${Method}`,
		);
	}

	const Webviews = ProxyOf(State, "ExtHostWebviews");

	await Webviews.$onMessage(
		Handle,

		SerializeMessage(RawMessage),

		Buffers,
	);

	NoteWebviewMessage(State, Handle);
}

/** Sends the vanilla ext-host terminate frame for a lifecycle notification. */
async function TerminateExtensionHost(
	State: ReverseState,
	Method: string,
): Promise<void> {

	const Sent = await SendExtensionHostTerminate(State.RPC);

	if (!Sent) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	return undefined;
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	{
		"$onMessage": {
			Kind: "Notification",

			Proxy: "$onMessage",

			Run: (Payload: any, State: ReverseState) =>
				DeliverWebviewMessage(Payload, State, "$onMessage"),

			Shape: "ExtHostWebviews",
		},

		"$shutdown": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "$shutdown"),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.close": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "extensionHost.close"),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.reload": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "extensionHost.reload"),

			Shape: "ExtHostExtensionService",
		},
	},
);

// =========================================================================
// Wave 2 reverse coverage: debug breakpoint deltas (task-18).
//
// Mountain's `$onDidChangeBreakpoints` (fanned back by Vine/Mountain
// `DebugLifecycle` for `debug.addBreakpoints` / `debug.removeBreakpoints`)
// carries `{ added, changed, removed }` with either workbench breakpoint
// records (`uri` + 1-based `lineNumber`/`column`, `name`, `dataId`) or vanilla
// ext-host DTOs. Vanilla `ExtHostDebugService.$acceptBreakpointsDelta`
// expects `IBreakpointDTO` records (`type: "source" | "function" | "data"`,
// `id`, 0-based `line`/`character`, `uri` components) and removed ids.
// =========================================================================

/** Extracts one breakpoint id (string, number or `{ id }`). */
function BreakpointIdOf(Raw: any): string | undefined {

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	if (Raw && typeof Raw === "object") {
		const Id = Raw.id ?? Raw.Id;

		if (typeof Id === "string" && Id.length > 0) return Id;

		if (typeof Id === "number" && Number.isFinite(Id)) return String(Id);
	}

	return undefined;
}

/** Normalizes one breakpoint record to the vanilla `IBreakpointDTO` shape. */
function BreakpointDtoOf(Raw: any): any {

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) return undefined;

	const Id = BreakpointIdOf(Raw);

	if (!Id) return undefined;

	const TypeRaw =
		typeof Raw.type === "string"
			? Raw.type
			: typeof Raw.kind === "string"
				? Raw.kind
				: "";

	const Type = TypeRaw.toLowerCase();

	const Enabled = typeof Raw.enabled === "boolean" ? Raw.enabled : true;

	const Out: any = { enabled: Enabled, id: Id };

	if (typeof Raw.condition === "string") Out.condition = Raw.condition;

	if (typeof Raw.hitCondition === "string") {
		Out.hitCondition = Raw.hitCondition;
	}

	if (typeof Raw.logMessage === "string") Out.logMessage = Raw.logMessage;

	if (typeof Raw.mode === "string") Out.mode = Raw.mode;

	if (
		Type === "function" ||
		typeof Raw.functionName === "string" ||
		(Type === "" &&
			typeof Raw.name === "string" &&
			Raw.uri === undefined &&
			Raw.location === undefined &&
			Raw.line === undefined &&
			Raw.lineNumber === undefined &&
			Raw.dataId === undefined &&
			Raw.src === undefined)
	) {
		Out.type = "function";

		Out.functionName =
			typeof Raw.functionName === "string"
				? Raw.functionName
				: typeof Raw.name === "string"
					? Raw.name
					: "";

		return Out;
	}

	if (Type === "data" || Raw.dataId !== undefined || Raw.src !== undefined) {
		Out.type = "data";

		const DataIdRaw =
			Raw.dataId ??
			Raw.src?.dataId ??
			Raw.src?.address ??
			Raw.src?.variable;

		Out.dataId =
			typeof DataIdRaw === "string"
				? DataIdRaw
				: DataIdRaw !== undefined && DataIdRaw !== null
					? String(DataIdRaw)
					: "";

		Out.label =
			typeof Raw.label === "string"
				? Raw.label
				: typeof Raw.description === "string"
					? Raw.description
					: "";

		Out.canPersist = Raw.canPersist === true;

		if (typeof Raw.accessType === "string") {
			Out.accessType = Raw.accessType;
		}

		return Out;
	}

	const Uri = NormalizeUri(
		Raw.uri ??
			Raw.resource ??
			Raw.location?.uri ??
			Raw.source?.uri,
	);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return undefined;
	}

	let Line = 0;

	let Character = 0;

	if (typeof Raw.line === "number" && Number.isFinite(Raw.line)) {
		Line = Math.max(0, Math.floor(Raw.line));
	} else if (
		typeof Raw.lineNumber === "number" &&
		Number.isFinite(Raw.lineNumber)
	) {
		Line = Math.max(0, Math.floor(Raw.lineNumber) - 1);
	} else if (
		typeof Raw.location?.range?.start?.line === "number" &&
		Number.isFinite(Raw.location.range.start.line)
	) {
		Line = Math.max(0, Math.floor(Raw.location.range.start.line));
	}

	if (typeof Raw.character === "number" && Number.isFinite(Raw.character)) {
		Character = Math.max(0, Math.floor(Raw.character));
	} else if (
		typeof Raw.column === "number" &&
		Number.isFinite(Raw.column)
	) {
		Character = Math.max(0, Math.floor(Raw.column) - 1);
	} else if (
		typeof Raw.location?.range?.start?.character === "number" &&
		Number.isFinite(Raw.location.range.start.character)
	) {
		Character = Math.max(
			0,
			Math.floor(Raw.location.range.start.character),
		);
	}

	Out.type = "source";

	Out.uri = Uri;

	Out.line = Line;

	Out.character = Character;

	return Out;
}

/** Normalizes a breakpoint list, expanding `sourceMulti` entries. */
function BreakpointDtosOf(Value: any): any[] {

	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	const Out: any[] = [];

	for (const Each of List) {
		if (
			Each &&
			typeof Each === "object" &&
			Array.isArray(Each.lines) &&
			(Each.type === "sourceMulti" || Each.uri !== undefined)
		) {
			for (const Line of Each.lines) {
				const Dto = BreakpointDtoOf({
					...Line,

					type: "source",

					uri:
						Line?.uri ??
						Line?.resource ??
						Each.uri ??
						Each.resource,
				});

				if (Dto) Out.push(Dto);
			}

			continue;
		}

		const Dto = BreakpointDtoOf(Each);

		if (Dto) Out.push(Dto);
	}

	return Out;
}

/** Builds the vanilla `IBreakpointsDelta` for `$acceptBreakpointsDelta`. */
function BreakpointDeltaOf(Payload: any, Method: string): any {

	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.delta &&
		typeof Raw.delta === "object" &&
		!Array.isArray(Raw.delta)
	) {
		Raw = Raw.delta;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidBreakpointDelta:${Method}`,
		);
	}

	const Added = BreakpointDtosOf(Raw.added ?? Raw.Added);

	const Changed = BreakpointDtosOf(Raw.changed ?? Raw.Changed);

	const Removed = (Array.isArray(Raw.removed)
		? Raw.removed
		: Array.isArray(Raw.Removed)
			? Raw.Removed
			: []
	)
		.map(BreakpointIdOf)
		.filter(Boolean);

	const Fallback =
		Added.length === 0 &&
		Changed.length === 0 &&
		Removed.length === 0 &&
		Array.isArray(Raw.breakpoints)
			? BreakpointDtosOf(Raw.breakpoints)
			: [];

	const Out: any = {};

	if (Added.length > 0 || Fallback.length > 0) {
		Out.added = Added.length > 0 ? Added : Fallback;
	}

	if (Changed.length > 0) Out.changed = Changed;

	if (Removed.length > 0) Out.removed = Removed;

	return Object.keys(Out).length > 0 ? Out : undefined;
}

/** Applies one normalized debug breakpoint delta to the ext host. */
async function ApplyBreakpointDelta(
	Payload: any,
	State: ReverseState,
	Method: string,
): Promise<undefined> {

	const Delta = BreakpointDeltaOf(Payload, Method);

	if (!Delta) return undefined;

	const Debug = ProxyOf(State, "ExtHostDebugService");

	await Debug.$acceptBreakpointsDelta(Delta);

	return undefined;
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	{
		"$onDidChangeBreakpoints": {
			Kind: "Notification",

			Proxy: "$acceptBreakpointsDelta",

			Run: (Payload: any, State: ReverseState) =>
				ApplyBreakpointDelta(
					Payload,
					State,
					"$onDidChangeBreakpoints",
				),

			Shape: "ExtHostDebugService",
		},

		"ExtHostDebugService$acceptBreakpointsDelta": {
			Kind: "Notification",

			Proxy: "$acceptBreakpointsDelta",

			Run: (Payload: any, State: ReverseState) =>
				ApplyBreakpointDelta(
					Payload,
					State,
					"ExtHostDebugService$acceptBreakpointsDelta",
				),

			Shape: "ExtHostDebugService",
		},
	},
);

/** Extracts a required SCM history-item id from a payload. */
function ScmHistoryItemIdOf(
	Payload: any,
	Method: string,
	Field: string,
): string {

	const Raw = Payload?.[Field] ?? Payload?.historyItemId ?? Payload?.id;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHistoryItemId:${Method}`,
	);
}

/** Extracts an optional SCM history-item parent id from a payload. */
function ScmHistoryParentIdOf(Payload: any): string | undefined {

	const Raw = Payload?.historyItemParentId ?? Payload?.parentId;

	if (typeof Raw === "string") return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	return undefined;
}

/** Extracts an SCM history-item-ref list, defaulting to an empty array. */
function ScmHistoryRefsOf(Payload: any): any[] {

	const Raw = Payload?.historyItemRefs ?? Payload?.refs;

	return Array.isArray(Raw) ? Raw : [];
}

/** Builds one request route that calls an `ExtHostSCM` method. */
function ScmHistoryRequestRoute(
	Method: string,

	Proxy: string,

	Build: (Payload: any, Method: string) => any[],
): ReverseRoute {

	return {
		Kind: "Request",

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM[Proxy](...Build(Payload, Method));
		},

		Shape: "ExtHostSCM",
	};
}

// SCM history provider requests that previously had no reverse route. Both
// Sky's `scm.*` wire names and the vanilla `ExtHostSCM$*` spellings map to the
// same ext-host method (see `extHostSCM.js`: `$provideHistoryItemChanges`,
// `$provideHistoryItemRefs`, `$resolveHistoryItem`,
// `$resolveHistoryItemChatContext`,
// `$resolveHistoryItemChangeRangeChatContext` and
// `$resolveHistoryItemRefsCommonAncestor`).
const ScmHistoryRoutes: Record<string, ReverseRoute> = {};

const ScmHistoryMethodTable: ReadonlyArray<{
	Wire: string;
	Proxy: string;
	Build: (Payload: any, Method: string) => any[];
}> = [
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),
			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),
			ScmHistoryParentIdOf(Payload),
			CancellationTokenStub,
		],
		Proxy: "$provideHistoryItemChanges",
		Wire: "scm.provideHistoryItemChanges",
	},
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),
			ScmHistoryRefsOf(Payload),
			CancellationTokenStub,
		],
		Proxy: "$provideHistoryItemRefs",
		Wire: "scm.provideHistoryItemRefs",
	},
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),
			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),
			CancellationTokenStub,
		],
		Proxy: "$resolveHistoryItem",
		Wire: "scm.resolveHistoryItem",
	},
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),
			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),
			CancellationTokenStub,
		],
		Proxy: "$resolveHistoryItemChatContext",
		Wire: "scm.resolveHistoryItemChatContext",
	},
	{
		Build: (Payload, Method) => {
			const Path =
				typeof Payload?.path === "string" ? Payload.path : "";

			if (Path.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingPath:${Method}`,
				);
			}

			return [
				ScmHandleOf(Payload, Method),
				ScmHistoryItemIdOf(Payload, Method, "historyItemId"),
				ScmHistoryParentIdOf(Payload),
				Path,
				CancellationTokenStub,
			];
		},
		Proxy: "$resolveHistoryItemChangeRangeChatContext",
		Wire: "scm.resolveHistoryItemChangeRangeChatContext",
	},
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),
			ScmHistoryRefsOf(Payload),
			CancellationTokenStub,
		],
		Proxy: "$resolveHistoryItemRefsCommonAncestor",
		Wire: "scm.resolveHistoryItemRefsCommonAncestor",
	},
];

for (const Entry of ScmHistoryMethodTable) {
	const Route = ScmHistoryRequestRoute(
		Entry.Wire,

		Entry.Proxy,

		Entry.Build,
	);

	ScmHistoryRoutes[Entry.Wire] = Route;

	ScmHistoryRoutes[`ExtHostSCM$${Entry.Proxy.slice(1)}`] = Route;
}

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	ScmHistoryRoutes,
);

// =====================================================================
// Wave 2 residual: debug session active/custom-event notifications.
//
// ## Contract
//
// - `ExtHostDebugService$acceptDebugSessionActiveChanged` (notification) ->
//   `ExtHostDebugService.$acceptDebugSessionActiveChanged(sessionDto)`.
//   Mountain's `DebugProvider` sends `[sessionDto]` (or `[null]` when no
//   session is focused); a null/absent payload clears the active session with
//   `undefined`. The legacy alias `ExtHostDebug$onDidChangeActiveDebugSession`
//   maps to the same ext-host method.
// - `ExtHostDebugService$acceptDebugSessionCustomEvent` (notification) ->
//   `ExtHostDebugService.$acceptDebugSessionCustomEvent(sessionDto, event)`.
//   Mountain sends `[sessionDto, { event, body }]`; the event envelope is
//   forwarded as `{ event, body }`. The legacy alias
//   `ExtHostDebug$onDidReceiveDebugSessionCustomEvent` maps to the same
//   ext-host method.
// - Verified against the compiled Rest ext host
//   (`out/vs/workbench/api/common/extHostDebugService.js`):
//   `$acceptDebugSessionActiveChanged(sessionDto)` and
//   `$acceptDebugSessionCustomEvent(sessionDto, event)`; Mountain's
//   `Configuration/Source/Environment/DebugProvider.rs` emits both under the
//   `ExtHostDebugService$` prefix. Session DTOs are normalized by
//   `DebugSessionDtoOf` (`folderUri` becomes URI components for `URI.revive`).
// =====================================================================

/** Extracts the optional active debug-session DTO (`null` clears it). */
function DebugActiveSessionOf(Payload: any, Method: string): any {

	let Raw = UnwrapValue(Payload);

	if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
		if (Object.prototype.hasOwnProperty.call(Raw, "sessionDto")) {
			Raw = Raw.sessionDto;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "session")) {
			Raw = Raw.session;
		}
	}

	if (
		Raw === null ||
		Raw === undefined ||
		(Array.isArray(Raw) && Raw.length === 0)
	) {
		return undefined;
	}

	return DebugSessionDtoOf(Raw, Method);
}

/** Extracts `[sessionDto, { event, body }]` for a custom debug-session event. */
function DebugCustomEventOf(
	Payload: any,
	Method: string,
): { Event: any; Session: any } {

	let SessionRaw: any;

	let EventRaw: any;

	let BodyRaw: any;

	if (Array.isArray(Payload)) {
		SessionRaw = Payload[0];

		EventRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		SessionRaw = Payload.sessionDto ?? Payload.session;

		EventRaw = Payload.event;

		BodyRaw = Payload.body;
	}

	let EventName = "";

	let Body = BodyRaw;

	if (EventRaw && typeof EventRaw === "object" && !Array.isArray(EventRaw)) {
		EventName = typeof EventRaw.event === "string" ? EventRaw.event : "";

		Body = EventRaw.body;
	} else if (typeof EventRaw === "string") {
		EventName = EventRaw;
	}

	if (EventName.length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDebugEvent:${Method}`,
		);
	}

	return {
		Event: { body: Body, event: EventName },

		Session: DebugSessionDtoOf(SessionRaw, Method),
	};
}

/** Appended debug-session notification routes (wave 2 residual). */
const DebugSessionActivityRoutes: Record<string, ReverseRoute> = {
	"ExtHostDebugService$acceptDebugSessionActiveChanged": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionActiveChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebugService$acceptDebugSessionActiveChanged";

			const Session = DebugActiveSessionOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionActiveChanged(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$onDidChangeActiveDebugSession": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionActiveChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$onDidChangeActiveDebugSession";

			const Session = DebugActiveSessionOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionActiveChanged(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebugService$acceptDebugSessionCustomEvent": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionCustomEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebugService$acceptDebugSessionCustomEvent";

			const { Event, Session } = DebugCustomEventOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionCustomEvent(Session, Event);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"ExtHostDebug$onDidReceiveDebugSessionCustomEvent": {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionCustomEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebug$onDidReceiveDebugSessionCustomEvent";

			const { Event, Session } = DebugCustomEventOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionCustomEvent(Session, Event);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	DebugSessionActivityRoutes,
);

// =========================================================================
// Wave 3 document metadata events (wave3-document-metadata, task-38).
//
// ## Contract
//
// - `$acceptModelLanguageChanged` (notification) ->
//   `ExtHostDocuments.$acceptModelLanguageChanged(uri, languageId)`. Mountain's
//   `DocumentProvider::Notifications` sends `[uriComponents, languageId]`;
//   `{ uri, languageId }` is accepted too. Vanilla ext host treats a language
//   change as remove + add and fires `onDidRemoveDocument` /
//   `onDidAddDocument`; the mirror updates `LanguageId` only (same lines and
//   identity).
// - `$acceptDirtyStateChanged` -> `$acceptDirtyStateChanged(uri, isDirty)`
//   with `[uriComponents, isDirty]` or `{ uri, isDirty }`; the ext host
//   updates `isDirty` and fires the content-change events with no changes.
//   Dirty state stays consistent with `$acceptModelChanged(uri, event,
//   isDirty)`: both carry Mountain's stored flag (save clears it, revert
//   sends clean in both events).
// - `$acceptReadonlyStateChanged` -> `$acceptReadonlyStateChanged(uri,
//   isReadonly)`; the ext host fires `onDidChangeDocumentReadonly` only when
//   the value flips.
// - `$acceptEncodingChanged` -> `$acceptEncodingChanged(uri, encoding)`; the
//   ext host fires the content-change events with no changes.
// - Each route also accepts the `ExtHostDocuments$<method>` spelling.
// - State machine: DocumentOpen (`$acceptModelAdded`) -> LanguageChanged /
//   ReadonlyChanged / EncodingChanged / DirtyChanged -> DocumentClosed
//   (`$acceptModelRemoved`). A metadata event for a URI that is not in the
//   EditorFlow document mirror raises
//   `Cocoon:Reverse:UnknownDocument:<method>` without calling the ext host.
// - Verified against the compiled Rest ext host
//   (`out/vs/workbench/api/common/extHostDocuments.js`): method names and
//   argument shapes above; `$acceptModelSaved` itself calls
//   `$acceptDirtyStateChanged(uri, false)`.
// =========================================================================

/** Extracts the value argument of a document metadata notification. */
function DocumentMetadataValueOf(Payload: any, Keys: string[]): any {
	let Raw: any;

	if (Array.isArray(Payload)) {
		Raw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) {
				Raw = Payload[Key];

				break;
			}
		}

		if (
			Raw === undefined &&
			Payload.event &&
			typeof Payload.event === "object"
		) {
			for (const Key of Keys) {
				if (Payload.event[Key] !== undefined) {
					Raw = Payload.event[Key];

					break;
				}
			}
		}

		if (Raw === undefined && Payload.value !== undefined) {
			Raw = Payload.value;
		}
	}

	return Raw;
}

/** Extracts a required boolean document-metadata argument. */
function DocumentBooleanMetadataOf(
	Payload: any,
	Method: string,
	Keys: string[],
	Label: string,
): boolean {
	const Raw = DocumentMetadataValueOf(Payload, Keys);

	if (typeof Raw === "boolean") return Raw;

	if (Raw === 0 || Raw === 1) return Raw === 1;

	if (Raw === "true") return true;

	if (Raw === "false") return false;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingArgument:${Method}:${Label}`,
	);
}

/** Extracts a required non-empty string document-metadata argument. */
function DocumentStringMetadataOf(
	Payload: any,
	Method: string,
	Keys: string[],
	Label: string,
): string {
	const Raw = DocumentMetadataValueOf(Payload, Keys);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingArgument:${Method}:${Label}`,
	);
}

/** Resolves the mirrored document for a metadata notification. */
function DocumentMirrorOf(
	State: ReverseState,
	Uri: any,
	Method: string,
): any {
	const Mirror = State.EditorFlow?.Documents.get(DocumentKeyOf(Uri));

	if (!Mirror) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownDocument:${Method}`,
		);
	}

	return Mirror;
}

/** Handles `$acceptModelLanguageChanged` and its ext-host alias. */
async function AcceptModelLanguageChanged(
	Payload: any,
	State: ReverseState,
	Method: string,
) {
	const Uri = DocumentUriOf(Payload, Method);

	const LanguageId = DocumentStringMetadataOf(
		Payload,
		Method,
		["languageId", "newLanguageId", "languageIdentifier", "language"],
		"languageId",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	// The ext host fires onDidRemoveDocument and onDidAddDocument around the
	// new language id; the mirror keeps the document and updates its language.
	await Documents.$acceptModelLanguageChanged(Uri, LanguageId);

	Mirror.LanguageId = LanguageId;

	return undefined;
}

/** Handles `$acceptDirtyStateChanged` and its ext-host alias. */
async function AcceptDirtyStateChanged(
	Payload: any,
	State: ReverseState,
	Method: string,
) {
	const Uri = DocumentUriOf(Payload, Method);

	const IsDirty = DocumentBooleanMetadataOf(
		Payload,
		Method,
		["isDirty", "dirty"],
		"isDirty",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptDirtyStateChanged(Uri, IsDirty);

	Mirror.IsDirty = IsDirty;

	return undefined;
}

/** Handles `$acceptReadonlyStateChanged` and its ext-host alias. */
async function AcceptReadonlyStateChanged(
	Payload: any,
	State: ReverseState,
	Method: string,
) {
	const Uri = DocumentUriOf(Payload, Method);

	const IsReadonly = DocumentBooleanMetadataOf(
		Payload,
		Method,
		["isReadonly", "isReadOnly", "readonly"],
		"isReadonly",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptReadonlyStateChanged(Uri, IsReadonly);

	Mirror.IsReadonly = IsReadonly;

	return undefined;
}

/** Handles `$acceptEncodingChanged` and its ext-host alias. */
async function AcceptEncodingChanged(
	Payload: any,
	State: ReverseState,
	Method: string,
) {
	const Uri = DocumentUriOf(Payload, Method);

	const Encoding = DocumentStringMetadataOf(
		Payload,
		Method,
		["encoding", "encodingId"],
		"encoding",
	);

	DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptEncodingChanged(Uri, Encoding);

	return undefined;
}

/** Builds the document metadata notification routes and their aliases. */
function DocumentMetadataRoutes(): Record<string, ReverseRoute> {
	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Method: string,
		Proxy: string,
		Run: (
			Payload: any,
			State: ReverseState,
			Method: string,
		) => Promise<unknown>,
	): void => {
		const Route: ReverseRoute = {
			Kind: "Notification",

			Proxy,

			Run: (Payload: any, State: ReverseState) =>
				Run(Payload, State, Method),

			Shape: "ExtHostDocuments",
		};

		Routes[Method] = Route;

		Routes[`ExtHostDocuments$${Method.slice(1)}`] = Route;
	};

	Add(
		"$acceptModelLanguageChanged",
		"$acceptModelLanguageChanged",
		AcceptModelLanguageChanged,
	);

	Add(
		"$acceptDirtyStateChanged",
		"$acceptDirtyStateChanged",
		AcceptDirtyStateChanged,
	);

	Add(
		"$acceptReadonlyStateChanged",
		"$acceptReadonlyStateChanged",
		AcceptReadonlyStateChanged,
	);

	Add(
		"$acceptEncodingChanged",
		"$acceptEncodingChanged",
		AcceptEncodingChanged,
	);

	return Routes;
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	DocumentMetadataRoutes(),
);

// =========================================================================
// Wave 3 custom editor resolve/save/undo/redo flow (wave3-custom-editors).
//
// The workbench sends the vanilla `ExtHostCustomEditorsShape` calls through
// Mountain's reverse bridge as `ExtHostCustomEditors$<method>`; each route
// below maps it to `ExtHostCustomEditors.$<method>`. Signatures and DTOs
// mirror the compiled read-only reference
// `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostCustomEditors.js`:
// `$createCustomDocument(resource, viewType, backupId, untitledDocumentData,
// token)`, `$resolveCustomEditor(resource, handle, viewType, initData,
// position, token)`, `$onSave`, `$onSaveAs`, `$undo`, `$redo`, `$revert`,
// `$resolveCustomEditorOutline`, `$resolveCustomEditorInlineDiff`,
// `$resolveCustomEditorSideBySideDiff`, `$disposeCustomDocument`,
// `$disposeEdits` and `$onMoveCustomEditor`.
//
// Mountain's legacy `ExtHostCustomEditors$onSaveCustomDocument` request route
// above stays as an alias for `$onSave`. The appended
// `ExtHostCustomEditors$resolveCustomEditor` route replaces the earlier legacy
// normalizer with one that accepts both the legacy
// `[resource, viewType, handle]` order and the vanilla
// `(resource, handle, viewType, initData, position, token)` order.
// =========================================================================

/** Reads a custom-editor positional or named argument. */
function CustomEditorArgumentOf(Payload: any, Index: number, Key: string): any {
	const Source =
		!Array.isArray(Payload) && Array.isArray(Payload?.args)
			? Payload.args
			: Payload;

	if (Array.isArray(Source)) return Source[Index];

	if (Source && typeof Source === "object") return Source[Key];

	return undefined;
}

/** Normalizes a custom-editor resource argument, rejecting a missing URI. */
function CustomEditorResourceOf(Value: any, Method: string): any {
	const Resource = NormalizeUri(Value);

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

	return Resource;
}

/** Normalizes a custom-editor view type, rejecting an empty value. */
function CustomEditorViewTypeOf(Value: any, Method: string): string {
	const ViewType =
		typeof Value === "string"
			? Value
			: Value &&
				  typeof Value === "object" &&
				  typeof Value.viewType === "string"
				? Value.viewType
				: "";

	if (!ViewType) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewType:${Method}`,
		);
	}

	return ViewType;
}

/** Normalizes a custom-editor webview handle, rejecting a missing value. */
function CustomEditorHandleOf(Value: any, Method: string): string | number {
	if (
		Value === undefined ||
		Value === null ||
		(typeof Value === "string" && Value.length === 0)
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return typeof Value === "number" || typeof Value === "string"
		? Value
		: String(Value);
}

/** Reads a non-negative editor-group position, defaulting to `0`. */
function CustomEditorPositionOf(Value: any): number {
	return typeof Value === "number" && Number.isFinite(Value) && Value >= 0
		? Value
		: 0;
}

/** Builds vanilla custom-editor panel init data while preserving extra fields. */
function CustomEditorPanelInitDataOf(Value: any): any {
	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)
			? Value
			: {};

	const ContentOptions = Raw.contentOptions ?? Raw.webviewOptions;

	const Options = Raw.options ?? Raw.panelOptions;

	return {
		...Raw,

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

/** True when a value looks like a generated webview/custom-editor handle. */
function LooksLikeCustomEditorHandle(Value: any): boolean {
	return (
		typeof Value === "number" ||
		(typeof Value === "string" &&
			(Value.length === 0 ||
				/^[0-9a-fA-F-]{8,}$/.test(Value) ||
				Value.startsWith("cel-") ||
				Value.startsWith("webview")))
	);
}

/** Extracts resolve arguments from either the legacy or the vanilla order. */
function CustomEditorResolveArgumentsOf(
	Payload: any,
	Method: string,
): {
	Resource: any;
	ViewType: string;
	Handle: string | number;
	InitData: any;
	Position: number;
} {
	if (!Array.isArray(Payload) && Array.isArray(Payload?.args)) {
		Payload = Payload.args;
	}

	if (!Array.isArray(Payload)) {
		return {
			Handle: CustomEditorHandleOf(
				Payload?.handle ??
					Payload?.webviewHandle ??
					Payload?.webviewPanelHandle,

				Method,
			),

			InitData: CustomEditorPanelInitDataOf(Payload?.initData),

			Position: CustomEditorPositionOf(Payload?.position),

			Resource: CustomEditorResourceOf(
				Payload?.resource ?? Payload?.uri,

				Method,
			),

			ViewType: CustomEditorViewTypeOf(Payload, Method),
		};
	}

	const Resource = CustomEditorResourceOf(Payload[0], Method);

	const Second = Payload[1];

	const Third = Payload[2];

	// Vanilla: [resource, handle, viewType, initData, position, token].
	// Legacy Mountain: [resource, viewType, handle, initData?, position?].
	const LooksVanilla =
		Payload.length >= 6 ||
		typeof Second === "number" ||
		(Payload.length >= 5 &&
			typeof Payload[4] === "number" &&
			Payload[3] !== null &&
			typeof Payload[3] === "object") ||
		(typeof Second === "string" &&
			typeof Third === "string" &&
			(Payload[3] !== undefined || Payload[4] !== undefined) &&
			LooksLikeCustomEditorHandle(Second));

	if (LooksVanilla) {
		return {
			Handle: CustomEditorHandleOf(Second, Method),

			InitData: CustomEditorPanelInitDataOf(Payload[3]),

			Position: CustomEditorPositionOf(Payload[4]),

			Resource,

			ViewType: CustomEditorViewTypeOf(Third, Method),
		};
	}

	return {
		Handle: CustomEditorHandleOf(Third, Method),

		InitData: CustomEditorPanelInitDataOf(Payload[3]),

		Position: CustomEditorPositionOf(Payload[4]),

		Resource,

		ViewType: CustomEditorViewTypeOf(Second, Method),
	};
}

/** Extracts `$createCustomDocument` arguments. */
function CustomEditorCreateDocumentArgumentsOf(
	Payload: any,
	Method: string,
): {
	Resource: any;
	ViewType: string;
	BackupId: string | undefined;
	UntitledDocumentData: any;
} {
	if (!Array.isArray(Payload) && Array.isArray(Payload?.args)) {
		Payload = Payload.args;
	}

	const ResourceRaw = Array.isArray(Payload)
		? Payload[0]
		: Payload?.resource ??
			Payload?.uri ??
			Payload?.document?.resource ??
			Payload?.identifier?.resource;

	const ViewTypeRaw = Array.isArray(Payload)
		? Payload[1]
		: Payload?.viewType ??
			Payload?.document?.viewType ??
			Payload?.identifier?.viewType;

	const BackupIdRaw = Array.isArray(Payload)
		? Payload[2]
		: Payload?.backupId ??
			Payload?.backupIdentifier ??
			Payload?.document?.backupId;

	const UntitledRaw = Array.isArray(Payload)
		? Payload[3]
		: Payload?.untitledDocumentData ?? Payload?.untitledData;

	let UntitledDocumentData: any;

	if (UntitledRaw === undefined || UntitledRaw === null) {
		UntitledDocumentData = undefined;
	} else if (
		typeof UntitledRaw === "string" ||
		Array.isArray(UntitledRaw)
	) {
		UntitledDocumentData = { buffer: UntitledRaw };
	} else if (typeof UntitledRaw === "object") {
		UntitledDocumentData =
			UntitledRaw.buffer !== undefined
				? UntitledRaw
				: { ...UntitledRaw, buffer: UntitledRaw.content };
	}

	return {
		BackupId:
			typeof BackupIdRaw === "string" && BackupIdRaw.length > 0
				? BackupIdRaw
				: undefined,

		Resource: CustomEditorResourceOf(ResourceRaw, Method),

		UntitledDocumentData,

		ViewType: CustomEditorViewTypeOf(ViewTypeRaw, Method),
	};
}

/** Extracts `(resource, viewType, editId, isDirty)` for `$undo`/`$redo`. */
function CustomEditorEditStateOf(
	Payload: any,
	Method: string,
): { Resource: any; ViewType: string; EditId: number; IsDirty: boolean } {
	const { Resource, ViewType } = CustomEditorDocumentOf(Payload, Method);

	const EditIdRaw = CustomEditorArgumentOf(Payload, 2, "editId");

	const EditId =
		typeof EditIdRaw === "number" && Number.isFinite(EditIdRaw)
			? EditIdRaw
			: Number(EditIdRaw) || 0;

	const DirtyRaw = CustomEditorArgumentOf(Payload, 3, "isDirty");

	const IsDirty =
		DirtyRaw === true || DirtyRaw === "true" || DirtyRaw === 1;

	return { EditId, IsDirty, Resource, ViewType };
}

/** Builds the custom-editor notification routes. */
function CustomEditorNotificationRoutes(): Record<string, ReverseRoute> {
	return {
		"ExtHostCustomEditors$resolveCustomEditor": {
			Kind: "Notification",

			Proxy: "$resolveCustomEditor",

			Run: async (Payload: any, State: ReverseState) => {
				const { Handle, InitData, Position, Resource, ViewType } =
					CustomEditorResolveArgumentsOf(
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

		"ExtHostCustomEditors$disposeCustomDocument": {
			Kind: "Notification",

			Proxy: "$disposeCustomDocument",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$disposeCustomDocument",
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$disposeCustomDocument(
					Resource,

					ViewType,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$disposeEdits": {
			Kind: "Notification",

			Proxy: "$disposeEdits",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$disposeEdits",
				);

				const EditIdsRaw = CustomEditorArgumentOf(
					Payload,
					2,
					"editIds",
				);

				const EditIds = Array.isArray(EditIdsRaw) ? EditIdsRaw : [];

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$disposeEdits(
					Resource,

					ViewType,

					EditIds,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$onMoveCustomEditor": {
			Kind: "Notification",

			Proxy: "$onMoveCustomEditor",

			Run: async (Payload: any, State: ReverseState) => {
				const Method = "ExtHostCustomEditors$onMoveCustomEditor";

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 0, "handle"),

					Method,
				);

				const NewResource = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "newResource") ??
						CustomEditorArgumentOf(Payload, 1, "resource"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 2, "viewType"),

					Method,
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$onMoveCustomEditor(
					Handle,

					NewResource,

					ViewType,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},
	};
}

/** Builds the custom-editor request routes. */
function CustomEditorRequestRoutes(): Record<string, ReverseRoute> {
	return {
		"ExtHostCustomEditors$createCustomDocument": {
			Kind: "Request",

			Proxy: "$createCustomDocument",

			Run: async (Payload: any, State: ReverseState) => {
				const { BackupId, Resource, UntitledDocumentData, ViewType } =
					CustomEditorCreateDocumentArgumentsOf(
						Payload,

						"ExtHostCustomEditors$createCustomDocument",
					);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$createCustomDocument(
					Resource,

					ViewType,

					BackupId,

					UntitledDocumentData,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$onSave": {
			Kind: "Request",

			Proxy: "$onSave",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$onSave",
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$onSave(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$onSaveAs": {
			Kind: "Request",

			Proxy: "$onSaveAs",

			Run: async (Payload: any, State: ReverseState) => {
				const Method = "ExtHostCustomEditors$onSaveAs";

				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					Method,
				);

				const Target = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 2, "targetResource") ??
						CustomEditorArgumentOf(Payload, 2, "target"),

					Method,
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$onSaveAs(
					Resource,

					ViewType,

					Target,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$undo": {
			Kind: "Request",

			Proxy: "$undo",

			Run: async (Payload: any, State: ReverseState) => {
				const { EditId, IsDirty, Resource, ViewType } =
					CustomEditorEditStateOf(
						Payload,

						"ExtHostCustomEditors$undo",
					);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$undo(
					Resource,

					ViewType,

					EditId,

					IsDirty,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$redo": {
			Kind: "Request",

			Proxy: "$redo",

			Run: async (Payload: any, State: ReverseState) => {
				const { EditId, IsDirty, Resource, ViewType } =
					CustomEditorEditStateOf(
						Payload,

						"ExtHostCustomEditors$redo",
					);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$redo(
					Resource,

					ViewType,

					EditId,

					IsDirty,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$revert": {
			Kind: "Request",

			Proxy: "$revert",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$revert",
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$revert(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$backup": {
			Kind: "Request",

			Proxy: "$backup",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$backup",
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$backup(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$resolveCustomEditorOutline": {
			Kind: "Request",

			Proxy: "$resolveCustomEditorOutline",

			Run: async (Payload: any, State: ReverseState) => {
				const Method = "ExtHostCustomEditors$resolveCustomEditorOutline";

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 0, "handle"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 1, "viewType"),

					Method,
				);

				const Resource = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 2, "resource") ??
						CustomEditorArgumentOf(Payload, 2, "uri"),

					Method,
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$resolveCustomEditorOutline(
					Handle,

					ViewType,

					Resource,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$resolveCustomEditorInlineDiff": {
			Kind: "Request",

			Proxy: "$resolveCustomEditorInlineDiff",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostCustomEditors$resolveCustomEditorInlineDiff";

				const Original = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 0, "originalResource") ??
						CustomEditorArgumentOf(Payload, 0, "original"),

					Method,
				);

				const Modified = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "modifiedResource") ??
						CustomEditorArgumentOf(Payload, 1, "modified"),

					Method,
				);

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 2, "handle"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 3, "viewType"),

					Method,
				);

				const InitData = CustomEditorPanelInitDataOf(
					CustomEditorArgumentOf(Payload, 4, "initData"),
				);

				const Position = CustomEditorPositionOf(
					CustomEditorArgumentOf(Payload, 5, "position"),
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$resolveCustomEditorInlineDiff(
					Original,

					Modified,

					Handle,

					ViewType,

					InitData,

					Position,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		"ExtHostCustomEditors$resolveCustomEditorSideBySideDiff": {
			Kind: "Request",

			Proxy: "$resolveCustomEditorSideBySideDiff",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostCustomEditors$resolveCustomEditorSideBySideDiff";

				const Original = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 0, "originalResource") ??
						CustomEditorArgumentOf(Payload, 0, "original"),

					Method,
				);

				const Modified = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "modifiedResource") ??
						CustomEditorArgumentOf(Payload, 1, "modified"),

					Method,
				);

				const WebviewHandlesRaw = CustomEditorArgumentOf(
					Payload,
					2,
					"webviewHandles",
				);

				const WebviewHandles =
					WebviewHandlesRaw &&
					typeof WebviewHandlesRaw === "object" &&
					!Array.isArray(WebviewHandlesRaw)
						? WebviewHandlesRaw
						: {};

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 3, "viewType"),

					Method,
				);

				const InitDataRaw = CustomEditorArgumentOf(
					Payload,
					4,
					"initData",
				);

				const InitData = {
					modified: CustomEditorPanelInitDataOf(
						InitDataRaw?.modified ?? InitDataRaw,
					),

					original: CustomEditorPanelInitDataOf(
						InitDataRaw?.original ?? InitDataRaw,
					),
				};

				const Position = CustomEditorPositionOf(
					CustomEditorArgumentOf(Payload, 5, "position"),
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				return CustomEditors.$resolveCustomEditorSideBySideDiff(
					Original,

					Modified,

					WebviewHandles,

					ViewType,

					InitData,

					Position,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},
	};
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	CustomEditorNotificationRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	CustomEditorRequestRoutes(),
);

// =========================================================================
// Wave 3 workspace exit (wave3-workspace-data, task-37): workbench
// `mainThreadWorkspace.$acceptWorkspaceData(workspaceData, mode)` snapshot and
// Mountain's `$deltaWorkSpaceFolders` alias share one accept/state machine.
//
// ## Contract
//
// - `$acceptWorkspaceData` (notification) ->
//   `ExtHostWorkspace.$acceptWorkspaceData(workspace, mode)`, the reverse of
//   the vanilla workbench `mainThreadWorkspace.$acceptWorkspaceData` call
//   (`$acceptWorkspaceData(workspace: IWorkspaceData | null, mode:
//   WorkbenchMode): void`). Payloads accept the positional
//   `[workspaceData, mode]` RPC argument array, `{ workspaceData, mode }`,
//   `{ workspace, mode }`, `{ data, mode }`, `{ arguments | args: ... }`
//   wrappers, a bare `IWorkspaceData`, or `null`. `mode` is forwarded as the
//   numeric `WorkbenchMode` (1 Editor, 2 Agents) and defaults to the last
//   accepted mode (initially 1) when absent.
// - `$deltaWorkSpaceFolders` remains the Mountain delta route/alias and shares
//   the same accept path: a payload carrying a `workspace` field uses that
//   full `IWorkspaceData` (`null` clears the workspace); otherwise its
//   `{ added, removed }` lists are applied to the cached workspace seeded once
//   from `LAND_INIT_DATA_FILE`.
// - Folder and configuration URIs are normalized to URI component records
//   (`NormalizeWorkspaceUriValue`) for both routes: component/URI objects from
//   the workbench snapshot, URI strings, and raw POSIX/Windows filesystem path
//   strings (Mountain's `WorkspaceWire` configuration shape) all become
//   `scheme`/`authority`/`path`/`query`/`fragment` records. Invalid
//   configuration values become `null`, invalid folder entries are dropped, a
//   missing folder `index` defaults to its array position, and
//   `id`/`name`/`isUntitled`/`transient` defaults are explicit.
// - Per-dispatcher `ReverseWorkspaceMirror` state machine: `Unloaded` ->
//   `WorkspaceLoaded` (first accepted workspace; seeded from init data when
//   `LAND_INIT_DATA_FILE` is readable so Drive's initial `$initializeWorkspace`
//   is not repeated) -> `FolderAdded` / `FolderRemoved` (delta route) ->
//   `WorkspaceDataAccepted` (full snapshot). An accept acknowledged as a
//   duplicate still advances the phase to the route's target state.
// - Duplicate suppression: the canonical
//   `(folders[{ uri, name, index }], configuration, mode)` signature (plus
//   `isUntitled` when a configuration is present, because it changes
//   `workspaceFile` for untitled workspaces) is remembered. When the Mountain
//   delta and the workbench snapshot describe the same folder set,
//   configuration and mode, only the first reaches the ext host; the second is
//   acknowledged without a second `$acceptWorkspaceData`, so
//   `workspaceFolders` / `onDidChangeWorkspaceFolders` fire once.
// - A failed ext-host accept restores the previous mirror, `State.Workspace`
//   and `State.WorkspaceSeeded`, then rethrows through the normal
//   `Cocoon:Reverse:Failed:<method>:<detail>` wrap.
//
// ## Limits
//
// - The duplicate key deliberately ignores `id`, `name` and `transient`, and
//   ignores `isUntitled` for configuration-less (folder-only) workspaces:
//   Mountain's `WorkspaceWire` and the workbench's `getWorkspaceData` compute
//   different ids/names and a different `isUntitled` for the same folder
//   workspace. When both senders disagree on those metadata fields, the first
//   accepted snapshot wins and the second is not forwarded.
// - Folder names are part of the key; if the two senders label the same folder
//   URI differently, both snapshots are accepted (a second
//   `onDidChangeWorkspace` with empty added/removed).
// - A workbench snapshot for an untitled workspace whose configuration is
//   present and whose `isUntitled` differs from an earlier Mountain delta is
//   treated as a distinct accept (the flag changes `workspaceFile`), so that
//   pair can produce one extra empty-folder event at startup.
// - The mirror is per dispatcher: a new `CreateReverse` re-seeds from
//   `LAND_INIT_DATA_FILE` and forgets prior signatures.
// - Dedup against the init-data snapshot assumes `Drive` initialized the ext
//   host from the same `LAND_INIT_DATA_FILE` workspace with mode 1. A reverse
//   workspace call that arrives before `Drive` runs still reaches the ext host
//   and can be overwritten when `Drive` sends `$initializeWorkspace`; ordering
//   belongs to `Drive` and the Mountain sender.
// =========================================================================

/** Lifecycle phases of the per-dispatcher workspace mirror. */
type ReverseWorkspacePhase =
	| "Unloaded"
	| "WorkspaceLoaded"
	| "FolderAdded"
	| "FolderRemoved"
	| "WorkspaceDataAccepted";

/**
 * Per-dispatcher workspace mirror. `Signature` is the last accepted
 * `(folders, configuration, mode)` key; it suppresses the duplicate Mountain
 * delta / workbench snapshot pair.
 */
interface ReverseWorkspaceMirror {
	/** Last accepted (or acknowledged duplicate) state-machine phase. */
	Phase: ReverseWorkspacePhase;

	/** Last accepted `WorkbenchMode` (1 Editor, 2 Agents). */
	Mode: number;

	/** Signature of the last accepted snapshot (`undefined` before load). */
	Signature: string | undefined;
}

const WorkspaceMirrors = new WeakMap<ReverseState, ReverseWorkspaceMirror>();

/** Returns (creating on first use) the workspace mirror for `State`. */
function WorkspaceMirrorOf(State: ReverseState): ReverseWorkspaceMirror {
	let Mirror = WorkspaceMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			Mode: WorkspaceMode,

			Phase: "Unloaded",

			Signature: undefined,
		};

		// `Drive` initialized the ext host from `LAND_INIT_DATA_FILE` with
		// mode 1 (`$initializeWorkspace`). Remember that snapshot so the first
		// matching workbench `$acceptWorkspaceData` is acknowledged instead of
		// firing a second `onDidChangeWorkspace`.
		try {
			const InitData = ReadInitDataFile();

			const Initial = NormalizeAcceptedWorkspace(
				InitData?.workspace ?? null,
			);

			State.Workspace = Initial;

			State.WorkspaceSeeded = true;

			if (InitData !== undefined) {
				Mirror.Phase = "WorkspaceLoaded";

				Mirror.Signature = WorkspaceAcceptSignature(
					Initial,
					Mirror.Mode,
				);
			}
		} catch {}

		WorkspaceMirrors.set(State, Mirror);
	}

	return Mirror;
}

/**
 * Normalizes a workspace URI value: URI components, URI strings, and raw
 * filesystem path strings (POSIX absolute or Windows drive paths, which
 * Mountain's `WorkspaceWire` configuration can carry) all become URI
 * component records.
 */
function NormalizeWorkspaceUriValue(Value: any): any {
	if (typeof Value === "string" && Value.length > 0) {
		const Trimmed = Value.trim();

		const IsWindowsPath = /^[A-Za-z]:[\\/]/.test(Trimmed);

		const IsPosixPath =
			Trimmed.startsWith("/") && !Trimmed.startsWith("//");

		const HasScheme = /^[A-Za-z][A-Za-z0-9+.-]*:/.test(Trimmed);

		if (IsWindowsPath) {
			const Slashed = Trimmed.replace(/\\/g, "/");

			return {
				authority: "",

				fragment: "",

				path: Slashed.startsWith("/") ? Slashed : `/${Slashed}`,

				query: "",

				scheme: "file",
			};
		}

		if (IsPosixPath && !HasScheme) {
			return {
				authority: "",

				fragment: "",

				path: Trimmed,

				query: "",

				scheme: "file",
			};
		}
	}

	return NormalizeUri(Value);
}

/** Normalizes a workspace configuration URI (`null` when absent/invalid). */
function NormalizeWorkspaceConfiguration(Value: any): any {
	if (Value === null || Value === undefined || Value === "") return null;

	const Uri = NormalizeWorkspaceUriValue(Value);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return null;
	}

	return Uri;
}

/** Normalizes one workspace folder entry (`undefined` when its URI is invalid). */
function NormalizeAcceptedWorkspaceFolder(
	Folder: any,
	Position: number,
): any {
	if (!Folder || typeof Folder !== "object") return undefined;

	const Uri = NormalizeWorkspaceUriValue(Folder.uri);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return undefined;
	}

	return {
		index:
			typeof Folder.index === "number" &&
			Number.isFinite(Folder.index)
				? Folder.index
				: Position,

		name: typeof Folder.name === "string" ? Folder.name : "",

		uri: Uri,
	};
}

/** Normalizes a vanilla `IWorkspaceData` snapshot (`null` stays `null`). */
function NormalizeAcceptedWorkspace(Data: any): any {
	if (!Data || typeof Data !== "object" || Array.isArray(Data)) return null;

	const Source: any = { ...Data };

	const Folders = (Array.isArray(Source.folders) ? Source.folders : [])
		.map((Folder: any, Position: number) =>
			NormalizeAcceptedWorkspaceFolder(Folder, Position),
		)
		.filter(Boolean);

	return {
		...Source,

		configuration: NormalizeWorkspaceConfiguration(Source.configuration),

		folders: Folders,

		id: typeof Source.id === "string" ? Source.id : "",

		isUntitled: Source.isUntitled === true,

		name: typeof Source.name === "string" ? Source.name : "",

		transient: Source.transient === true,
	};
}

/** Canonical URI key for workspace comparison (all URI components). */
function WorkspaceUriKey(Value: any): string {
	const Uri = NormalizeUri(Value);

	if (!Uri || typeof Uri !== "object") return "";

	return StableConfigurationJson({
		authority: Uri.authority ?? "",

		fragment: Uri.fragment ?? "",

		path: Uri.path ?? "",

		query: Uri.query ?? "",

		scheme: Uri.scheme ?? "",
	});
}

/** Canonical key of the accepted workspace folders, configuration and mode. */
function WorkspaceAcceptSignature(Workspace: any, Mode: number): string {
	const Configuration = Workspace?.configuration ?? null;

	const Folders = Array.isArray(Workspace?.folders)
		? Workspace.folders
		: [];

	const Key: any = {
		configuration: Configuration
			? WorkspaceUriKey(Configuration)
			: null,

		folders: Folders.map((Folder: any) => ({
			index: typeof Folder?.index === "number" ? Folder.index : 0,

			name: typeof Folder?.name === "string" ? Folder.name : "",

			uri: WorkspaceUriKey(Folder?.uri),
		})),

		mode: Mode,
	};

	// For multi-root/untitled workspaces the untitled flag changes the ext-host
	// `workspaceFile` (it synthesizes an untitled URI). A folder-only workspace
	// has no configuration, so the flag does not affect the extension API.
	if (Configuration) Key.isUntitled = Workspace?.isUntitled === true;

	return StableConfigurationJson(Key);
}

/** Coerces a wire workbench mode to a positive number, else `Fallback`. */
function WorkspaceModeOf(Raw: any, Fallback: number): number {
	if (typeof Raw === "number" && Number.isFinite(Raw) && Raw > 0) {
		return Raw;
	}

	if (typeof Raw === "string" && /^\d+$/.test(Raw.trim())) {
		const Parsed = Number(Raw.trim());

		if (Number.isFinite(Parsed) && Parsed > 0) return Parsed;
	}

	return Fallback;
}

/** Extracts the snapshot workspace and mode for `$acceptWorkspaceData`. */
function WorkspaceAcceptPayloadOf(
	Payload: any,
	State: ReverseState,
): { Workspace: any; Mode: number } {
	let Raw = Payload;

	// Unwrap the ext-host RPC `{ arguments | args: ... }` envelope.
	for (let Depth = 0; Depth < 4; Depth++) {
		if (
			Raw &&
			typeof Raw === "object" &&
			!Array.isArray(Raw) &&
			(Raw.arguments !== undefined || Raw.args !== undefined)
		) {
			const Inner = Raw.arguments !== undefined ? Raw.arguments : Raw.args;

			if (Inner && (Array.isArray(Inner) || typeof Inner === "object")) {
				Raw = Inner;

				continue;
			}
		}

		break;
	}

	const Mirror = WorkspaceMirrorOf(State);

	let Candidate: any;

	let ModeRaw: any;

	if (Array.isArray(Raw)) {
		Candidate = Raw[0];

		ModeRaw = Raw[1];
	} else if (Raw === null || Raw === undefined) {
		Candidate = null;
	} else if (typeof Raw === "object") {
		if (Object.prototype.hasOwnProperty.call(Raw, "workspaceData")) {
			Candidate = Raw.workspaceData;

			ModeRaw = Raw.mode;
		} else if (
			Object.prototype.hasOwnProperty.call(Raw, "added") ||
			Object.prototype.hasOwnProperty.call(Raw, "removed")
		) {
			// A delta payload forwarded to the snapshot route: apply the same
			// folder delta to the cached workspace.
			Candidate = WorkspaceDataOf(Raw, State);

			ModeRaw = Raw.mode;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "workspace")) {
			Candidate = Raw.workspace;

			ModeRaw = Raw.mode;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "data")) {
			Candidate = Raw.data;

			ModeRaw = Raw.mode;
		} else {
			Candidate = Raw;

			ModeRaw = Raw.mode;
		}
	} else {
		Candidate = Raw;
	}

	return {
		Mode: WorkspaceModeOf(ModeRaw, Mirror.Mode),

		Workspace: NormalizeAcceptedWorkspace(Candidate),
	};
}

/** Extracts the full workspace, mode and phase for `$deltaWorkSpaceFolders`. */
function DeltaWorkspaceAcceptOf(
	Payload: any,
	State: ReverseState,
): { Workspace: any; Mode: number; Phase: ReverseWorkspacePhase } {
	const Mirror = WorkspaceMirrorOf(State);

	const Mode = WorkspaceModeOf(Payload?.mode, Mirror.Mode);

	const Workspace = NormalizeAcceptedWorkspace(
		WorkspaceDataOf(Payload, State),
	);

	const Added =
		Array.isArray(Payload?.added) && Payload.added.length > 0;

	const Removed =
		Array.isArray(Payload?.removed) && Payload.removed.length > 0;

	const HasSnapshot =
		Payload &&
		typeof Payload === "object" &&
		Object.prototype.hasOwnProperty.call(Payload, "workspace");

	// `WorkspaceDataOf` removes first and appends additions, so an addition
	// wins when one delta carries both lists.
	const Phase: ReverseWorkspacePhase = Added
		? "FolderAdded"
		: Removed
			? "FolderRemoved"
			: HasSnapshot
				? "WorkspaceDataAccepted"
				: "WorkspaceLoaded";

	return { Mode, Phase, Workspace };
}

/** Applies one normalized workspace snapshot, suppressing duplicate accepts. */
async function ApplyAcceptedWorkspace(
	State: ReverseState,
	Workspace: any,
	Mode: number,
	Phase: ReverseWorkspacePhase,
): Promise<void> {
	const Mirror = WorkspaceMirrorOf(State);

	const Signature = WorkspaceAcceptSignature(Workspace, Mode);

	if (Mirror.Signature === Signature) {
		// The other sender (Mountain delta vs workbench snapshot) already
		// delivered this folder set/configuration/mode: acknowledge without a
		// second ext-host accept, but complete the state machine.
		Mirror.Mode = Mode;

		Mirror.Phase = Phase;

		return;
	}

	const PreviousMode = Mirror.Mode;

	const PreviousPhase = Mirror.Phase;

	const PreviousSignature = Mirror.Signature;

	const PreviousWorkspace = State.Workspace;

	const PreviousSeeded = State.WorkspaceSeeded;

	if (Mirror.Phase === "Unloaded") {
		Mirror.Phase = "WorkspaceLoaded";
	}

	Mirror.Mode = Mode;

	Mirror.Phase = Phase;

	Mirror.Signature = Signature;

	State.Workspace = Workspace;

	State.WorkspaceSeeded = true;

	try {
		const ExtHostWorkspace = ProxyOf(State, "ExtHostWorkspace");

		await ExtHostWorkspace.$acceptWorkspaceData(Workspace, Mode);
	} catch (Failure: unknown) {
		Mirror.Mode = PreviousMode;

		Mirror.Phase = PreviousPhase;

		Mirror.Signature = PreviousSignature;

		State.Workspace = PreviousWorkspace;

		State.WorkspaceSeeded = PreviousSeeded;

		throw Failure;
	}
}

/** Appended workspace notification routes (wave 3 workspace exit). */
const WorkspaceAcceptanceRoutes: Record<string, ReverseRoute> = {
	"$acceptWorkspaceData": {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const { Workspace, Mode } = WorkspaceAcceptPayloadOf(
				Payload,
				State,
			);

			await ApplyAcceptedWorkspace(
				State,
				Workspace,
				Mode,
				"WorkspaceDataAccepted",
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},

	"$deltaWorkSpaceFolders": {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const { Workspace, Mode, Phase } = DeltaWorkspaceAcceptOf(
				Payload,
				State,
			);

			await ApplyAcceptedWorkspace(State, Workspace, Mode, Phase);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	WorkspaceAcceptanceRoutes,
);

// =========================================================================
// Wave 3 graceful extension-host shutdown/reload (wave3-graceful-shutdown).
//
// Replaces the Wave 1/2 terminate routes with lifecycle-aware ones. The
// lifecycle cell lives in `Protocol/ReverseDefaults` and is reset to `Running`
// by `Main.ts` for each protocol session:
//   Running -> ShutdownRequested -> Deactivating -> Flushed -> Exited
//   Running -> Reloading -> Deactivating -> Flushed -> Exited
// `$shutdown` / `extensionHost.close` request ShutdownRequested;
// `extensionHost.reload` requests Reloading. The first accepted request sends
// one vanilla `MessageType.Terminate` frame and moves to Deactivating; a
// duplicate/retried notification while the host is already terminating or
// exited returns without sending a second frame (each activated extension is
// deactivated at most once by the vanilla `terminate` guard). When the frame
// cannot be sent (runtime classes or `RPC._protocol` unavailable) the state
// is reverted to Running and the notification rejects with
// `Cocoon:Reverse:Shutdown:Unavailable:<method>`, matching the Wave 1/2
// contract. The payload may carry `{ sessionId }` for correlation; Cocoon
// only records it in the lifecycle snapshot because the vanilla ext host
// hosts one session. Storage flush and process exit are owned by `Main.ts`
// (`WaitForExtensionHostStorageFlush` + exit gate), and relaunch/reattach
// after a reload is owned by Mountain.
// =========================================================================

/** Extracts the optional debug-session id from a lifecycle payload. */
function LifecycleSessionIdOf(Payload: any): string | undefined {

	const Raw =
		Payload?.sessionId ??
		Payload?.SessionId ??
		Payload?.session ??
		Payload?.id;

	return typeof Raw === "string" && Raw.length > 0 ? Raw : undefined;
}

/** Sends one terminate frame and records the lifecycle transition. */
async function RequestExtensionHostTermination(
	State: ReverseState,
	Method: string,
	Payload: any,
): Promise<void> {

	const {
		AbortExtensionHostTermination,
		BeginExtensionHostTermination,
		MarkExtensionHostDeactivating,
	} = await import("./ReverseDefaults.js");

	const SessionId = LifecycleSessionIdOf(Payload);

	// Already terminating or exited: idempotent, never a second frame.
	if (!BeginExtensionHostTermination(Method, SessionId)) {
		return;
	}

	let Sent = false;

	try {
		Sent = await SendExtensionHostTerminate(State.RPC);
	} catch (Failure) {
		AbortExtensionHostTermination();

		throw Failure;
	}

	if (!Sent) {
		AbortExtensionHostTermination();

		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	MarkExtensionHostDeactivating();

	return undefined;
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	{
		"$shutdown": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(State, "$shutdown", Payload),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.close": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(
					State,
					"extensionHost.close",
					Payload,
				),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.reload": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(
					State,
					"extensionHost.reload",
					Payload,
				),

			Shape: "ExtHostExtensionService",
		},
	},
);

// =========================================================================
// Wave 3: webview binary messages and state round-trip (task-39).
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
// Wave 4: reverse-audit residuals (task-45).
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
// `sky://editor/apply-text-edits` metadata (phase/editId/label/dirty) is what
// Sky's model consumes.
// =========================================================================

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	{
		"url:openExternal": {
			Kind: "Notification",

			Proxy: "$openUri",

			Run: async (Payload: any, State: ReverseState) => {
				const OpenerIdRaw =
					Payload?.openerId ?? Payload?.openerID ?? Payload?.id;

				const OpenerId =
					typeof OpenerIdRaw === "string"
						? OpenerIdRaw
						: OpenerIdRaw !== undefined && OpenerIdRaw !== null
							? String(OpenerIdRaw)
							: "";

				if (!OpenerId) {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						"Cocoon:Reverse:MissingOpenerId:url:openExternal",
					);
				}

				const UriRaw =
					Payload?.uri ?? Payload?.url ?? Payload?.resolvedUri;

				if (
					UriRaw === undefined ||
					UriRaw === null ||
					UriRaw === ""
				) {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						"Cocoon:Reverse:MissingUri:url:openExternal",
					);
				}

				const Uri = NormalizeUri(UriRaw);

				const Openers = ProxyOf(State, "ExtHostUriOpeners");

				await Openers.$openUri(
					OpenerId,

					{ resolvedUri: Uri, sourceUri: Uri },

					CancellationTokenStub,
				);

				return undefined;
			},

			Shape: "ExtHostUriOpeners",
		},
	},
);

// =========================================================================
// Wave 5: chat/LM/testing/notebook provider pulls and callbacks (task-65).
//
// Chat resource pulls:
//   Mountain `MainThreadChat` (registerPromptFileProvider/onDidChangePromptFiles
//   and the `provide*` getters) sends
//   `ExtHostChatProvider$providePromptFiles` (alias
//   `ExtHostChatAgents2$providePromptFiles`) -> `ExtHostChatAgents2.
//   $providePromptFiles(handle, type, context, token)`, which invokes the
//   extension's registered prompt-file provider (`provideCustomAgents`/
//   `provideInstructions`/`providePromptFiles`/`provideSkills`/`provideHooks`)
//   and answers the resource DTO array. Change notifications
//   `ExtHostChatAgents2$onDidChangeCustomAgents`/`Instructions`/`Skills`/
//   `SlashCommands`/`Hooks`/`Plugins` clear the ext host's cached
//   `_customAgents`/... promise and fire the extension-facing event.
//   State machine: ProviderRegistered -> ResourcesPulled -> RegistryMerged ->
//   ChangeNotified; a missing handle rejects with MissingHandle and an
//   unknown shape falls back to `{}` context.
//
// LanguageModel callbacks:
//   `ExtHostEmbeddings$provideEmbeddings(handle, input, token)` runs the
//   extension embeddings provider (number[][] reply);
//   `ExtHostLanguageModelTools$invokeTool(dto, token)` (alias
//   `ExtHostChatSkills$invokeTool`) runs the extension tool handler
//   (`LanguageModelToolResult` DTO reply), with `$handleToolStream`,
//   `$prepareToolInvocation` and `$countTokensForInvocation` mapped too;
//   `ExtHostAiRelatedInformation$provideAiRelatedInformation(handle, query,
//   token)` runs one related-information provider;
//   `ExtHostAiEmbeddingVector$provideAiEmbeddingVector(handle, strings, token)`
//   runs the AI embedding-vector provider. Chat-model handlers map
//   `ExtHostChatProvider$provideLanguageModelChatInfo(vendor, options, token)`
//   (also fills the ext host `_localModels` cache), `$provideTokenLength`,
//   `$isFileIgnored`, `$startChatRequest`, `$cancelLanguageModelChatRequest`,
//   `$acceptResponsePart` and `$acceptResponseDone` so a chat request can
//   stream parts back to the requesting extension. State machine:
//   ProviderRegistered -> CallbackRequested -> ReplyForwarded; a failed
//   ext-host call rejects the route and Mountain surfaces it as an explicit
//   error.
//
// Testing coverage details:
//   `test.getCoverageDetails` (alias `ExtHostTesting$getCoverageDetails`) ->
//   `ExtHostTesting.$getCoverageDetails(coverageId, testId, token)`, the
//   vanilla `$getCoverageDetails` pull used by Rest's `ApplyTestCoverage`
//   workbench `TestCoverage` callback and by Mountain's MainThreadTesting
//   `getCoverageDetails` handler. A missing coverage id rejects with
//   MissingCoverageId; `testId` defaults to `undefined`.
//
// Notebook acceptance notifications:
//   `ExtHostNotebook$acceptDocumentAndEditorsDelta` (alias
//   `$acceptDocumentAndEditorsDelta`) -> `ExtHostNotebook.
//   $acceptDocumentAndEditorsDelta({ value: delta })`;
//   `ExtHostNotebookEditors$acceptEditorPropertiesChanged(id, data)` and
//   `$acceptEditorViewColumns(data)`;
//   `ExtHostNotebookDocuments$acceptModelChanged(uri, { value: event },
//   isDirty, newMetadata)`, `$acceptDirtyStateChanged(uri, isDirty)` and
//   `$acceptModelSaved(uri)` (the existing `$acceptModelChanged`/
//   `$acceptDirtyStateChanged`/`$acceptModelSaved` keys stay mapped to
//   `ExtHostDocuments` for text documents);
//   `ExtHostNotebookKernels$acceptNotebookAssociation(handle, uri, value)` and
//   `$acceptKernelMessageFromRenderer(handle, editorId, message)`.
//   State machine: DocumentOpened -> EditorAttached -> PropertiesChanged ->
//   Saved; URIs are normalized with `NormalizeUri` for `URI.revive`.
//
// Limits:
//   - The ext host's `provideCustomAgents`/`provideInstructions`/`provideSkills`/
//     `provideSlashCommands`/`provideHooks`/`providePlugins` methods are
//     in-process API getters that call back into Mountain's MainThreadChat
//     handlers; they are intentionally not reverse routes (calling them from
//     Mountain would only echo the Mountain registries). Only
//     `$providePromptFiles` is a provider pull.
//   - `ExtHostNotebookDocuments$acceptModelChanged` and the notebook
//     `$acceptDirtyStateChanged`/`$acceptModelSaved` routes accept only the
//     prefixed names because the unprefixed names belong to
//     `ExtHostDocuments`.
//   - The routes forward payloads as-is; Mountain owns the DTO normalization
//     (empty `cells` in `addedDocuments`, default `source`/`sessionTypes`).
// =========================================================================

/** Unwraps a `{ value: [...] }` serializable-buffer envelope or a bare array. */
function Wave5ArrayOf(Value: any): any[] {
	if (Array.isArray(Value)) {
		return Value;
	}

	if (Value && Array.isArray(Value.value)) {
		return Value.value;
	}

	return [];
}

/** Reads a required ext-host handle (number or numeric/string key). */
function Wave5HandleOf(Value: any, Method: string): any {
	if (typeof Value === "number" && Number.isFinite(Value)) {
		return Value;
	}

	if (typeof Value === "string" && Value.length > 0) {
		const Numeric = Number(Value);

		return Number.isFinite(Numeric) && String(Numeric) === Value
			? Numeric
			: Value;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
}

/** Reads one positional or named payload argument. */
function Wave5ArgumentOf(Payload: any, Index: number, Key: string): any {
	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Builds the shared chat prompt-file pull route. */
function Wave5ProvidePromptFilesRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$providePromptFiles",

		Shape: "ExtHostChatAgents2",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"providePromptFiles",
			);

			const Type = Wave5ArgumentOf(Payload, 1, "type") ?? "";

			const Context = Wave5ArgumentOf(Payload, 2, "context") ?? {};

			const ChatAgents = ProxyOf(State, "ExtHostChatAgents2");

			return ChatAgents.$providePromptFiles(
				Handle,
				Type,
				Context,
				CancellationTokenStub,
			);
		},
	};
}

/** Builds one `ExtHostChatAgents2.$onDidChange*` cache-clearing notification. */
function Wave5ChatChangeRoute(Method: string): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostChatAgents2",

		Run: async (_Payload: any, State: ReverseState) => {
			const ChatAgents = ProxyOf(State, "ExtHostChatAgents2");

			await ChatAgents[Method]();

			return undefined;
		},
	};
}

/** Builds the shared coverage-details pull route. */
function Wave5CoverageDetailsRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$getCoverageDetails",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const CoverageId =
				Wave5ArgumentOf(Payload, 0, "coverageId") ??
				Wave5ArgumentOf(Payload, 0, "id");

			if (typeof CoverageId !== "string" || CoverageId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingCoverageId:test.getCoverageDetails",
				);
			}

			const TestId = Wave5ArgumentOf(Payload, 1, "testId");

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getCoverageDetails(
				CoverageId,

				TestId ?? undefined,

				CancellationTokenStub,
			);
		},
	};
}

/** Builds the shared notebook document/editor delta notification route. */
function Wave5NotebookDeltaRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Delta = Payload?.value ?? Payload;

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			await Notebook.$acceptDocumentAndEditorsDelta({ value: Delta });

			return undefined;
		},
	};
}

/** Wave 5 reverse requests for chat, language-model, testing and notebook pulls. */
const Wave5RequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostChatProvider$providePromptFiles": Wave5ProvidePromptFilesRoute(),

	"ExtHostChatAgents2$providePromptFiles": Wave5ProvidePromptFilesRoute(),

	"ExtHostEmbeddings$provideEmbeddings": {
		Kind: "Request",

		Proxy: "$provideEmbeddings",

		Shape: "ExtHostEmbeddings",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostEmbeddings$provideEmbeddings",
			);

			const Raw = Wave5ArgumentOf(Payload, 1, "input");

			const Input =
				Raw === undefined
					? []
					: Array.isArray(Raw)
						? Raw
						: [Raw];

			const Embeddings = ProxyOf(State, "ExtHostEmbeddings");

			return Embeddings.$provideEmbeddings(
				Handle,
				Input,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostAiEmbeddingVector$provideAiEmbeddingVector": {
		Kind: "Request",

		Proxy: "$provideAiEmbeddingVector",

		Shape: "ExtHostAiEmbeddingVector",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostAiEmbeddingVector$provideAiEmbeddingVector",
			);

			const Strings = Wave5ArrayOf(
				Wave5ArgumentOf(Payload, 1, "strings"),
			);

			const Vectors = ProxyOf(State, "ExtHostAiEmbeddingVector");

			return Vectors.$provideAiEmbeddingVector(
				Handle,
				Strings,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostAiRelatedInformation$provideAiRelatedInformation": {
		Kind: "Request",

		Proxy: "$provideAiRelatedInformation",

		Shape: "ExtHostAiRelatedInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostAiRelatedInformation$provideAiRelatedInformation",
			);

			const Query = Wave5ArgumentOf(Payload, 1, "query") ?? {};

			const Related = ProxyOf(State, "ExtHostAiRelatedInformation");

			return Related.$provideAiRelatedInformation(
				Handle,
				Query,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostLanguageModelTools$invokeTool": {
		Kind: "Request",

		Proxy: "$invokeTool",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const Dto = Array.isArray(Payload)
				? Payload[0]
				: Payload?.dto ?? Payload;

			const Tools = ProxyOf(State, "ExtHostLanguageModelTools");

			return Tools.$invokeTool(Dto, CancellationTokenStub);
		},
	},

	"ExtHostChatSkills$invokeTool": {
		Kind: "Request",

		Proxy: "$invokeTool",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const Dto = Array.isArray(Payload)
				? Payload[0]
				: Payload?.dto ?? Payload;

			const Tools = ProxyOf(State, "ExtHostLanguageModelTools");

			return Tools.$invokeTool(Dto, CancellationTokenStub);
		},
	},

	"ExtHostLanguageModelTools$handleToolStream": {
		Kind: "Request",

		Proxy: "$handleToolStream",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolId = Wave5ArgumentOf(Payload, 0, "toolId") ?? "";

			const Context = Wave5ArgumentOf(Payload, 1, "context") ?? {};

			const Tools = ProxyOf(State, "ExtHostLanguageModelTools");

			return Tools.$handleToolStream(
				ToolId,
				Context,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostLanguageModelTools$prepareToolInvocation": {
		Kind: "Request",

		Proxy: "$prepareToolInvocation",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolId = Wave5ArgumentOf(Payload, 0, "toolId") ?? "";

			const Context = Wave5ArgumentOf(Payload, 1, "context") ?? {};

			const Tools = ProxyOf(State, "ExtHostLanguageModelTools");

			return Tools.$prepareToolInvocation(
				ToolId,
				Context,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostLanguageModelTools$countTokensForInvocation": {
		Kind: "Request",

		Proxy: "$countTokensForInvocation",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const CallId = Wave5ArgumentOf(Payload, 0, "callId") ?? "";

			const Input = Wave5ArgumentOf(Payload, 1, "input") ?? "";

			const Tools = ProxyOf(State, "ExtHostLanguageModelTools");

			return Tools.$countTokensForInvocation(
				CallId,
				Input,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostChatProvider$provideLanguageModelChatInfo": {
		Kind: "Request",

		Proxy: "$provideLanguageModelChatInfo",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const Vendor = Wave5ArgumentOf(Payload, 0, "vendor") ?? "";

			const Options = Wave5ArgumentOf(Payload, 1, "options") ?? {};

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			return ChatProvider.$provideLanguageModelChatInfo(
				Vendor,
				Options,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostChatProvider$provideTokenLength": {
		Kind: "Request",

		Proxy: "$provideTokenLength",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelId = Wave5ArgumentOf(Payload, 0, "modelId") ?? "";

			const Value = Wave5ArgumentOf(Payload, 1, "value") ?? "";

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			return ChatProvider.$provideTokenLength(
				ModelId,
				Value,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostChatProvider$isFileIgnored": {
		Kind: "Request",

		Proxy: "$isFileIgnored",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostChatProvider$isFileIgnored",
			);

			const UriRaw = Wave5ArgumentOf(Payload, 1, "uri");

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			return ChatProvider.$isFileIgnored(
				Handle,

				UriRaw === undefined ? undefined : NormalizeUri(UriRaw),

				CancellationTokenStub,
			);
		},
	},

	"ExtHostChatProvider$startChatRequest": {
		Kind: "Request",

		Proxy: "$startChatRequest",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelId = Wave5ArgumentOf(Payload, 0, "modelId") ?? "";

			const RequestId = Wave5ArgumentOf(Payload, 1, "requestId") ?? 0;

			const From = Wave5ArgumentOf(Payload, 2, "from");

			const MessagesRaw = Wave5ArgumentOf(Payload, 3, "messages");

			const Messages =
				MessagesRaw &&
				typeof MessagesRaw === "object" &&
				"value" in MessagesRaw
					? MessagesRaw
					: { value: Wave5ArrayOf(MessagesRaw) };

			const Options = Wave5ArgumentOf(Payload, 4, "options") ?? {};

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$startChatRequest(
				ModelId,
				RequestId,
				From,
				Messages,
				Options,
				CancellationTokenStub,
			);

			return undefined;
		},
	},

	"test.getCoverageDetails": Wave5CoverageDetailsRoute(),

	"ExtHostTesting$getCoverageDetails": Wave5CoverageDetailsRoute(),
};

/** Wave 5 reverse notifications for chat change, LM stream and notebook acceptance. */
const Wave5NotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostChatAgents2$onDidChangeCustomAgents":
		Wave5ChatChangeRoute("$onDidChangeCustomAgents"),

	"ExtHostChatAgents2$onDidChangeInstructions":
		Wave5ChatChangeRoute("$onDidChangeInstructions"),

	"ExtHostChatAgents2$onDidChangeSkills":
		Wave5ChatChangeRoute("$onDidChangeSkills"),

	"ExtHostChatAgents2$onDidChangeSlashCommands":
		Wave5ChatChangeRoute("$onDidChangeSlashCommands"),

	"ExtHostChatAgents2$onDidChangeHooks":
		Wave5ChatChangeRoute("$onDidChangeHooks"),

	"ExtHostChatAgents2$onDidChangePlugins":
		Wave5ChatChangeRoute("$onDidChangePlugins"),

	"ExtHostChatProvider$cancelLanguageModelChatRequest": {
		Kind: "Notification",

		Proxy: "$cancelLanguageModelChatRequest",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId =
				Wave5ArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			ChatProvider.$cancelLanguageModelChatRequest(RequestId);

			return undefined;
		},
	},

	"ExtHostChatProvider$acceptResponsePart": {
		Kind: "Notification",

		Proxy: "$acceptResponsePart",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId =
				Wave5ArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChunkRaw = Wave5ArgumentOf(Payload, 1, "chunk");

			const Chunk =
				ChunkRaw &&
				typeof ChunkRaw === "object" &&
				"value" in ChunkRaw
					? ChunkRaw
					: { value: Wave5ArrayOf(ChunkRaw) };

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$acceptResponsePart(RequestId, Chunk);

			return undefined;
		},
	},

	"ExtHostChatProvider$acceptResponseDone": {
		Kind: "Notification",

		Proxy: "$acceptResponseDone",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId =
				Wave5ArgumentOf(Payload, 0, "requestId") ?? 0;

			const Error = Wave5ArgumentOf(Payload, 1, "error");

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$acceptResponseDone(
				RequestId,

				Error ?? undefined,
			);

			return undefined;
		},
	},

	"ExtHostNotebook$acceptDocumentAndEditorsDelta":
		Wave5NotebookDeltaRoute(),

	"$acceptDocumentAndEditorsDelta": Wave5NotebookDeltaRoute(),

	"ExtHostNotebookEditors$acceptEditorPropertiesChanged": {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Shape: "ExtHostNotebookEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = Wave5ArgumentOf(Payload, 0, "id") ?? "";

			const Data = Wave5ArgumentOf(Payload, 1, "data") ?? {};

			const Editors = ProxyOf(State, "ExtHostNotebookEditors");

			Editors.$acceptEditorPropertiesChanged(Id, Data);

			return undefined;
		},
	},

	"ExtHostNotebookEditors$acceptEditorViewColumns": {
		Kind: "Notification",

		Proxy: "$acceptEditorViewColumns",

		Shape: "ExtHostNotebookEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = Array.isArray(Payload)
				? Payload[0]
				: Payload?.data ?? Payload ?? {};

			const Editors = ProxyOf(State, "ExtHostNotebookEditors");

			Editors.$acceptEditorViewColumns(Data);

			return undefined;
		},
	},

	"ExtHostNotebookDocuments$acceptModelChanged": {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Shape: "ExtHostNotebookDocuments",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = Wave5ArgumentOf(Payload, 0, "uri");

			const EventRaw = Wave5ArgumentOf(Payload, 1, "event") ?? {};

			const Event =
				EventRaw &&
				typeof EventRaw === "object" &&
				"value" in EventRaw
					? EventRaw
					: { value: EventRaw };

			const IsDirty = Wave5ArgumentOf(Payload, 2, "isDirty") ?? false;

			const NewMetadata = Wave5ArgumentOf(Payload, 3, "newMetadata");

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptModelChanged(
				NormalizeUri(UriRaw),
				Event,
				IsDirty,
				NewMetadata,
			);

			return undefined;
		},
	},

	"ExtHostNotebookDocuments$acceptDirtyStateChanged": {
		Kind: "Notification",

		Proxy: "$acceptDirtyStateChanged",

		Shape: "ExtHostNotebookDocuments",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = Wave5ArgumentOf(Payload, 0, "uri");

			const IsDirty = Wave5ArgumentOf(Payload, 1, "isDirty") ?? false;

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptDirtyStateChanged(NormalizeUri(UriRaw), IsDirty);

			return undefined;
		},
	},

	"ExtHostNotebookDocuments$acceptModelSaved": {
		Kind: "Notification",

		Proxy: "$acceptModelSaved",

		Shape: "ExtHostNotebookDocuments",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = Wave5ArgumentOf(Payload, 0, "uri");

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptModelSaved(NormalizeUri(UriRaw));

			return undefined;
		},
	},

	"ExtHostNotebookKernels$acceptNotebookAssociation": {
		Kind: "Notification",

		Proxy: "$acceptNotebookAssociation",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$acceptNotebookAssociation",
			);

			const UriRaw = Wave5ArgumentOf(Payload, 1, "uri");

			const Value = Wave5ArgumentOf(Payload, 2, "value") ?? false;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptNotebookAssociation(
				Handle,
				NormalizeUri(UriRaw),
				Value,
			);

			return undefined;
		},
	},

	"$acceptNotebookAssociation": {
		Kind: "Notification",

		Proxy: "$acceptNotebookAssociation",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"$acceptNotebookAssociation",
			);

			const UriRaw = Wave5ArgumentOf(Payload, 1, "uri");

			const Value = Wave5ArgumentOf(Payload, 2, "value") ?? false;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptNotebookAssociation(
				Handle,
				NormalizeUri(UriRaw),
				Value,
			);

			return undefined;
		},
	},

	"ExtHostNotebookKernels$acceptKernelMessageFromRenderer": {
		Kind: "Notification",

		Proxy: "$acceptKernelMessageFromRenderer",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$acceptKernelMessageFromRenderer",
			);

			const EditorId = Wave5ArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = Wave5ArgumentOf(Payload, 2, "message");

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptKernelMessageFromRenderer(
				Handle,
				EditorId,
				Message,
			);

			return undefined;
		},
	},

	"$acceptKernelMessageFromRenderer": {
		Kind: "Notification",

		Proxy: "$acceptKernelMessageFromRenderer",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"$acceptKernelMessageFromRenderer",
			);

			const EditorId = Wave5ArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = Wave5ArgumentOf(Payload, 2, "message");

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptKernelMessageFromRenderer(
				Handle,
				EditorId,
				Message,
			);

			return undefined;
		},
	},
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave5RequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave5NotificationRoutes,
);

// =========================================================================
// Wave 6: language registry / syntax highlighting theme, workspace
// will-file-operation and secret-change routes (task-72).
//
// Language registry and syntax highlighting:
//   `$acceptLanguageIds` (alias `ExtHostLanguages$acceptLanguageIds`) ->
//   `ExtHostLanguages.$acceptLanguageIds(ids)`. The payload is `{ ids: [...] }`
//   or a bare string array (Mountain's `GetLanguages` registry: the builtin
//   baseline plus every scanned extension's `contributes.languages[].id`); the
//   ext host caches the list for `vscode.languages.getLanguages()`.
//   `$acceptSyntaxHighlightingThemeChanged` (alias
//   `ExtHostLanguages$acceptSyntaxHighlightingThemeChanged`) ->
//   `ExtHostLanguages.$acceptSyntaxHighlightingThemeChanged()`, which fires
//   `vscode.languages.onDidChangeSyntaxHighlighting` (the ext host's method
//   takes no arguments). State machine: LanguageRegistryChanged -> IdsAccepted
//   and ColorThemeChanged -> SyntaxHighlightingThemeChanged.
//
// Workspace will-events:
//   `$onWillRunFileOperation` (request; alias
//   `ExtHostFileSystemEventService$onWillRunFileOperation`) ->
//   `ExtHostFileSystemEventService.$onWillRunFileOperation(operation, files,
//   timeout, CancellationTokenStub)`. `operation` is FileOperation (0 CREATE,
//   1 DELETE, 2 MOVE, 3 COPY); create/delete/copy files are `{ target }`
//   entries and move files are `{ source, target }` entries, built from
//   Mountain's `{ uri }` / `{ oldUri, newUri }` records like the did routes.
//   The ext host awaits every extension participant and answers
//   `{ edit: { edits }, extensionNames }` or `undefined`; Mountain applies the
//   returned text edits before running the real operation and then sends the
//   existing `$acceptDid*Files` notifications unchanged. State machine:
//   OperationStarted -> ParticipantsAwaited -> EditApplied -> OperationRan ->
//   DidNotified.
//
// Secrets:
//   `$onDidChangePassword` (alias `ExtHostSecretState$onDidChangePassword`) ->
//   `ExtHostSecretState.$onDidChangePassword({ extensionId, key })`; the ext
//   host filters by extension id and fires `context.secrets.onDidChange({ key
//   })`. The identity must be a non-empty `extensionId` and a string `key`;
//   anything else answers `Cocoon:Reverse:MissingSecretIdentity`.
//
// Limits:
//   - `$onWillRunFileOperation` forwards text-edit participants only;
//     file-operation edits (`oldResource`/`newResource`) in a participant
//     WorkspaceEdit are dropped because Mountain's `ApplyWorkSpaceEdit`
//     accepts text edits only.
//   - The will request carries Mountain's participant timeout plus transport
//     grace; it has no `CancelOperation` cancellation token.
//   - Language ids are pushed by Mountain on extension scan, install,
//     uninstall and enablement changes; `GetLanguages` stays the source of
//     truth.
// =========================================================================

/** Normalizes the `$acceptLanguageIds` payload into the vanilla string list. */
function Wave6LanguageIdsOf(Payload: any, Method: string): string[] {
	const Raw = Array.isArray(Payload)
		? Payload
		: (Payload?.ids ?? Payload?.languageIds ?? Payload?.value);

	if (!Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingLanguageIds:${Method}`,
		);
	}

	return Raw.filter((Each: any): Each is string => typeof Each === "string");
}

/** Builds the shared `$acceptLanguageIds` notification route. */
function Wave6AcceptLanguageIdsRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptLanguageIds",

		Shape: "ExtHostLanguages",

		Run: async (Payload: any, State: ReverseState) => {
			const Ids = Wave6LanguageIdsOf(Payload, "$acceptLanguageIds");

			const Languages = ProxyOf(State, "ExtHostLanguages");

			await Languages.$acceptLanguageIds(Ids);

			return undefined;
		},
	};
}

/** Builds the shared `$acceptSyntaxHighlightingThemeChanged` route. */
function Wave6SyntaxHighlightingThemeChangedRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptSyntaxHighlightingThemeChanged",

		Shape: "ExtHostLanguages",

		Run: async (_Payload: any, State: ReverseState) => {
			const Languages = ProxyOf(State, "ExtHostLanguages");

			await Languages.$acceptSyntaxHighlightingThemeChanged();

			return undefined;
		},
	};
}

/** Normalizes the FileOperation discriminant (number, numeric or name). */
function Wave6FileOperationOf(Payload: any): number {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.operation ?? Payload?.kind);

	const Named: Record<string, number> = {
		copy: 3,
		create: 0,
		delete: 1,
		move: 2,
		rename: 2,
		write: 4,
	};

	if (typeof Raw === "string") {
		const Lowered = Raw.toLowerCase();

		if (Lowered in Named) {
			const NamedValue = Named[Lowered];

			if (NamedValue !== undefined) {
				return NamedValue;
			}
		}

		const Numeric = Number(Raw);

		if (Number.isInteger(Numeric) && Numeric >= 0 && Numeric <= 4) {
			return Numeric;
		}
	}

	if (typeof Raw === "number" && Number.isInteger(Raw) && Raw >= 0 && Raw <= 4) {
		return Raw;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		"Cocoon:Reverse:MissingOperation:$onWillRunFileOperation",
	);
}

/** Reads the participant timeout from the will-operation payload. */
function Wave6ParticipantTimeoutOf(Payload: any): number {
	const Raw = Array.isArray(Payload)
		? Payload[2]
		: (Payload?.timeout ?? Payload?.timeoutMs);

	return typeof Raw === "number" && Number.isFinite(Raw) && Raw > 0
		? Raw
		: 5000;
}

/** Builds the shared `$onWillRunFileOperation` request route. */
function Wave6WillRunFileOperationRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$onWillRunFileOperation",

		Shape: "ExtHostFileSystemEventService",

		Run: async (Payload: any, State: ReverseState) => {
			const Operation = Wave6FileOperationOf(Payload);

			const FilesPayload = Array.isArray(Payload)
				? { files: Payload[1] }
				: { files: Payload?.files };

			const Files =
				Operation === 2
					? RenamedFilesOf(
							FilesPayload,

							"$onWillRunFileOperation",
						)
					: FileTargetsOf(
							FilesPayload,

							"$onWillRunFileOperation",
						);

			const Timeout = Wave6ParticipantTimeoutOf(Payload);

			const Events = ProxyOf(State, "ExtHostFileSystemEventService");

			return Events.$onWillRunFileOperation(
				Operation,

				Files,

				Timeout,

				CancellationTokenStub,
			);
		},
	};
}

/** Builds the shared `$onDidChangePassword` notification route. */
function Wave6SecretChangedRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidChangePassword",

		Shape: "ExtHostSecretState",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = Array.isArray(Payload)
				? { extensionId: Payload[0], key: Payload[1] }
				: (Payload ?? {});

			const ExtensionId =
				Record.extensionId ?? Record.extension_id ?? Record.id;

			const Key = Record.key;

			if (
				typeof ExtensionId !== "string" ||
				ExtensionId.length === 0 ||
				typeof Key !== "string"
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingSecretIdentity:$onDidChangePassword",
				);
			}

			const Secrets = ProxyOf(State, "ExtHostSecretState");

			await Secrets.$onDidChangePassword({
				extensionId: ExtensionId,

				key: Key,
			});

			return undefined;
		},
	};
}

/** Wave 6 reverse requests for workspace will-file-operation participants. */
const Wave6RequestRoutes: Record<string, ReverseRoute> = {
	"$onWillRunFileOperation": Wave6WillRunFileOperationRoute(),

	"ExtHostFileSystemEventService$onWillRunFileOperation":
		Wave6WillRunFileOperationRoute(),
};

/** Wave 6 reverse notifications for languages, syntax highlighting and secrets. */
const Wave6NotificationRoutes: Record<string, ReverseRoute> = {
	"$acceptLanguageIds": Wave6AcceptLanguageIdsRoute(),

	"ExtHostLanguages$acceptLanguageIds": Wave6AcceptLanguageIdsRoute(),

	"$acceptSyntaxHighlightingThemeChanged":
		Wave6SyntaxHighlightingThemeChangedRoute(),

	"ExtHostLanguages$acceptSyntaxHighlightingThemeChanged":
		Wave6SyntaxHighlightingThemeChangedRoute(),

	"$onDidChangePassword": Wave6SecretChangedRoute(),

	"ExtHostSecretState$onDidChangePassword": Wave6SecretChangedRoute(),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave6RequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave6NotificationRoutes,
);

// =========================================================================
// Wave 6 callbacks: storage value broadcast, telemetry level init/change,
// tunnel/port callbacks, browser/CDP callbacks, debug-visualizer callbacks
// and edit-session callbacks.
//
// ## Contract
//
// Every route below targets a real method on the compiled vanilla ext host
// (`Element/Mountain/Target/frontend/Static/Application/vs/workbench/api/common`
// is the compiled reference; `Element/Rest/Target/Microsoft/VSCode/out` holds
// the matching main-thread senders):
//
// - Storage: `ExtHostStorage$acceptValue` / `$acceptValue` ->
//   `ExtHostStorage.$acceptValue(shared, key, value)`. `value` is the raw
//   JSON text of the memento map; objects are serialized here. Mountain sends
//   it from `Environment/StorageProvider` for shared-scope writes and from
//   `Track/Effect/CreateEffectForRequest/Storage.rs` after the ext host's own
//   `$setValue`, so `onDidChangeStorage` fires for the matching extension id
//   and the memento cache is refreshed. State machine: Stored -> Broadcast ->
//   MementoUpdated.
// - Telemetry: `ExtHostTelemetry$initializeTelemetryLevel` ->
//   `$initializeTelemetryLevel(level, supportsTelemetry, productConfig)` at
//   Cocoon connect, and `ExtHostTelemetry$onDidChangeTelemetryLevel` ->
//   `$onDidChangeTelemetryLevel(level)` when `telemetry.telemetryLevel` /
//   `telemetry.enableTelemetry` changes. `level` is the vanilla
//   `TelemetryLevel` enum (0 off, 1 crash, 2 error, 3 all); Mountain's
//   `EnvironmentProvider` maps configuration to it. State machine:
//   Initialized(level) -> LevelChanged -> LoggersUpdated.
// - Tunnel/port: `ExtHostTunnelService$onDidTunnelsChange` ->
//   `$onDidTunnelsChange()` after Mountain opens/closes a tunnel;
//   `ExtHostTunnelService$closeTunnel` -> `$closeTunnel(remote, silent)` so
//   the extension-side tunnel object is disposed;
//   `ExtHostTunnelService$registerCandidateFinder` ->
//   `$registerCandidateFinder(enable)` when the tunnel provider is activated;
//   requests `ExtHostTunnelService$providePortAttributes` ->
//   `$providePortAttributes(handles, ports, pid, commandLine, token)` and
//   `ExtHostTunnelService$applyCandidateFilter` -> `$applyCandidateFilter(candidates)`
//   are the pull side for port detection. State machine:
//   TunnelProviderRegistered -> TunnelOpened -> TunnelsChanged ->
//   TunnelClosed; port candidates: CandidatesFound -> AttributesProvided /
//   Filtered.
// - Browser/CDP: `ExtHostBrowsers$onDidOpenBrowserTab(dto)`,
//   `$onDidCloseBrowserTab(browserId)`, `$onDidChangeActiveBrowserTab(browserId)`,
//   `$onDidChangeBrowserTabState(dto)`, `$onCDPSessionMessage(sessionId,
//   message)` and `$onCDPSessionClosed(sessionId)`. Mountain emits the tab
//   lifecycle from `WindowProvider` and `MainThreadServices`' real
//   `BrowserTabs`/`CDPSessions` registries; CDP message/close callbacks are
//   available for a real CDP backend (Mountain records messages only). State
//   machine: TabOpened -> TabActivated -> TabStateChanged -> TabClosed;
//   CDPSessionStarted -> Message -> Closed.
// - Debug visualizer: `ExtHostDebugService$provideDebugVisualizers(extensionId,
//   id, context, token)` / `$resolveDebugVisualizer(id, token)` /
//   `$getVisualizerTreeItem(treeId, element)` /
//   `$getVisualizerTreeItemChildren(treeId, element)` /
//   `$editVisualizerTreeItem(element, value)` (requests) and
//   `$executeDebugVisualizerCommand(id)` / `$disposeDebugVisualizers(ids)` /
//   `$disposeVisualizedTree(element)` (notifications). State machine:
//   ProviderRegistered -> VisualizersProvided -> VisualizerResolved ->
//   TreeItemRequested/Edited -> Disposed.
// - Edit session: `ExtHostWorkspace$getEditSessionIdentifier(workspaceFolder,
//   token)` and `$provideEditSessionIdentityMatch(workspaceFolder, identity1,
//   identity2, token)` (requests) plus
//   `$onWillCreateEditSessionIdentity(workspaceFolder, token, timeout)`
//   (request). `workspaceFolder` is normalized with `NormalizeUri` so
//   `URI.revive` sees real URI components. State machine:
//   ProviderRegistered -> IdentifierRequested/Matched ->
//   WillCreateParticipantsFired.
//
// ## Limits
//
// - Mountain's `DebugVisualizers`/`DebugVisualizerTrees` registries are
//   populated, but no Mountain or Sky UI flow calls the visualizer pull
//   routes yet; the routes exist so a caller can drive them without adding
//   new reverse names. `EditSessionIdentityProviders` now has real Mountain
//   senders (see Wave 12 below):
//   `WorkspaceProvider.AnnounceWorkspaceFolderIdentity` sends
//   `$onWillCreateEditSessionIdentity`, `$getEditSessionIdentifier` and
//   `$provideEditSessionIdentityMatch` when workspace folders are added.
// - Mountain has no browser CDP backend: `$onCDPSessionMessage` and
//   `$onCDPSessionClosed` are only emitted by a caller that owns a CDP
//   session; `MainThreadServices`' `sendCDPMessage` records the message in
//   `CDPSessions` without a reply.
// - `$providePortAttributes` is not triggered by a Mountain port scanner (none
//   exists); it answers a caller that supplies handles/ports.
//   `$applyCandidateFilter` is called by Mountain's `onFoundNewCandidates`
//   before it records the filtered candidates.
// - Telemetry `level` accepts the numeric enum or the setting strings
//   `off`/`crash`/`error`/`all`; `productConfig` defaults to
//   `{ usage: true, error: true }` when absent.
// - `$acceptValue` requires a non-empty `key`; a missing key answers
//   `Cocoon:Reverse:MissingKey:acceptValue` instead of firing a memento change
//   for the wrong extension.
// - The routes forward payloads as-is (object or positional array); Mountain
//   owns DTO normalization.
// =========================================================================

/** Reads one positional or named payload argument. */
function Wave6CallbacksArgumentOf(
	Payload: any,
	Index: number,
	Key: string,
): any {
	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Unwraps a `{ value: [...] }` envelope or a bare array into an array. */
function Wave6CallbacksArrayOf(Value: any): any[] {
	if (Array.isArray(Value)) {
		return Value;
	}

	if (Value && Array.isArray(Value.value)) {
		return Value.value;
	}

	return [];
}

/** Coerces a boolean-ish payload value. */
function Wave6CallbacksBoolOf(Value: any, Fallback: boolean): boolean {
	if (typeof Value === "boolean") {
		return Value;
	}

	if (typeof Value === "number") {
		return Value !== 0;
	}

	if (typeof Value === "string") {
		return Value === "true" || Value === "1";
	}

	return Fallback;
}

/** Coerces a string-ish payload value (URI objects included). */
function Wave6CallbacksTextOf(Value: any): string {
	if (typeof Value === "string") {
		return Value;
	}

	if (typeof Value === "number" || typeof Value === "boolean") {
		return String(Value);
	}

	if (Value && typeof Value === "object") {
		for (const Key of ["external", "value", "path", "fsPath", "id", "handle"]) {
			if (typeof Value[Key] === "string") {
				return Value[Key];
			}
		}
	}

	return "";
}

/** Serializes the raw memento state text `$acceptValue` expects. */
function Wave6CallbacksRawStateOf(Value: any): string {
	if (typeof Value === "string") {
		return Value;
	}

	if (Value === undefined || Value === null) {
		return "null";
	}

	try {
		const Text = JSON.stringify(Value);

		return Text === undefined ? String(Value) : Text;
	} catch {
		return String(Value);
	}
}

/** Maps a telemetry level number or setting string to `TelemetryLevel`. */
function Wave6CallbacksLevelOf(Value: any): number {
	if (typeof Value === "number" && Number.isFinite(Value)) {
		return Math.max(0, Math.min(3, Math.trunc(Value)));
	}

	const Text = Wave6CallbacksTextOf(Value).toLowerCase();

	switch (Text) {
		case "crash":
			return 1;

		case "error":
			return 2;

		case "all":
		case "usage":
			return 3;

		case "off":
		case "none":
		default:
			return 0;
	}
}

/** Builds the shared `ExtHostStorage.$acceptValue` notification route. */
function Wave6CallbacksAcceptValueRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptValue",

		Shape: "ExtHostStorage",

		Run: async (Payload: any, State: ReverseState) => {
			const Shared = Wave6CallbacksBoolOf(
				Wave6CallbacksArgumentOf(Payload, 0, "shared"),

				false,
			);

			const Key = Wave6CallbacksTextOf(
				Wave6CallbacksArgumentOf(Payload, 1, "key"),
			);

			if (Key.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingKey:acceptValue",
				);
			}

			const Raw = Wave6CallbacksArgumentOf(Payload, 2, "value");

			const Storage = ProxyOf(State, "ExtHostStorage");

			Storage.$acceptValue(
				Shared,
				Key,
				Wave6CallbacksRawStateOf(Raw),
			);

			return undefined;
		},
	};
}

/** Builds the `ExtHostTelemetry.$initializeTelemetryLevel` notification route. */
function Wave6CallbacksInitializeTelemetryRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$initializeTelemetryLevel",

		Shape: "ExtHostTelemetry",

		Run: async (Payload: any, State: ReverseState) => {
			const Level = Wave6CallbacksLevelOf(
				Wave6CallbacksArgumentOf(Payload, 0, "level"),
			);

			const Supports = Wave6CallbacksBoolOf(
				Wave6CallbacksArgumentOf(Payload, 1, "supportsTelemetry"),

				false,
			);

			const RawConfig = Wave6CallbacksArgumentOf(
				Payload,
				2,
				"productConfig",
			);

			const ProductConfig =
				RawConfig && typeof RawConfig === "object"
					? {
							error: RawConfig.error !== false,

							usage: RawConfig.usage !== false,
						}
					: { error: true, usage: true };

			const Telemetry = ProxyOf(State, "ExtHostTelemetry");

			Telemetry.$initializeTelemetryLevel(
				Level,
				Supports,
				ProductConfig,
			);

			return undefined;
		},
	};
}

/** Builds the `ExtHostTelemetry.$onDidChangeTelemetryLevel` route. */
function Wave6CallbacksTelemetryLevelRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidChangeTelemetryLevel",

		Shape: "ExtHostTelemetry",

		Run: async (Payload: any, State: ReverseState) => {
			const Level = Wave6CallbacksLevelOf(
				Wave6CallbacksArgumentOf(Payload, 0, "level"),
			);

			const Telemetry = ProxyOf(State, "ExtHostTelemetry");

			Telemetry.$onDidChangeTelemetryLevel(Level);

			return undefined;
		},
	};
}

/** Builds the `ExtHostTunnelService.$closeTunnel(remote, silent)` route. */
function Wave6CallbacksCloseTunnelRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$closeTunnel",

		Shape: "ExtHostTunnelService",

		Run: async (Payload: any, State: ReverseState) => {
			const RawRemote = Wave6CallbacksArgumentOf(Payload, 0, "remote");

			const Remote =
				RawRemote && typeof RawRemote === "object"
					? RawRemote
					: Payload &&
						  typeof Payload === "object" &&
						  ("host" in Payload || "port" in Payload)
						? Payload
						: {};

			const Silent = Wave6CallbacksBoolOf(
				Wave6CallbacksArgumentOf(Payload, 1, "silent"),

				false,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$closeTunnel(Remote, Silent);

			return undefined;
		},
	};
}

/** Builds the `ExtHostTunnelService.$onDidTunnelsChange()` route. */
function Wave6CallbacksTunnelsChangedRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidTunnelsChange",

		Shape: "ExtHostTunnelService",

		Run: async (_Payload: any, State: ReverseState) => {
			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$onDidTunnelsChange();

			return undefined;
		},
	};
}

/** Builds the `ExtHostTunnelService.$registerCandidateFinder(enable)` route. */
function Wave6CallbacksCandidateFinderRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$registerCandidateFinder",

		Shape: "ExtHostTunnelService",

		Run: async (Payload: any, State: ReverseState) => {
			const Enable = Wave6CallbacksBoolOf(
				Wave6CallbacksArgumentOf(Payload, 0, "enable"),

				false,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$registerCandidateFinder(Enable);

			return undefined;
		},
	};
}

/** Normalizes a browser-tab DTO for `ExtHostBrowsers`. */
function Wave6CallbacksTabDtoOf(Payload: any): any {
	const Raw =
		Wave6CallbacksArgumentOf(Payload, 0, "dto") ??
		Wave6CallbacksArgumentOf(Payload, 0, "tab") ??
		(Array.isArray(Payload) ? Payload[0] : Payload);

	const Source = Raw && typeof Raw === "object" ? Raw : {};

	return {
		favicon:
			Source.favicon ?? Source.Favicon ?? Source.icon ?? null,

		id: Wave6CallbacksTextOf(
			Source.id ?? Source.ID ?? Source.browserId ?? Source.handle,
		),

		title: Wave6CallbacksTextOf(Source.title ?? Source.Title),

		url:
			Wave6CallbacksTextOf(Source.url ?? Source.URL ?? Source.uri) ||
			"about:blank",
	};
}

/** Builds one `ExtHostBrowsers.$onDid*` notification route. */
function Wave6CallbacksBrowserTabRoute(
	Method: string,
	Read: (Payload: any) => any,
): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostBrowsers",

		Run: async (Payload: any, State: ReverseState) => {
			const Browsers = ProxyOf(State, "ExtHostBrowsers");

			await Browsers[Method](Read(Payload));

			return undefined;
		},
	};
}

/** Builds one `ExtHostBrowsers.$onCDP*` notification route. */
function Wave6CallbacksCdpRoute(Method: string): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostBrowsers",

		Run: async (Payload: any, State: ReverseState) => {
			const SessionId = Wave6CallbacksTextOf(
				Wave6CallbacksArgumentOf(Payload, 0, "sessionId"),
			);

			const Browsers = ProxyOf(State, "ExtHostBrowsers");

			if (Method === "$onCDPSessionMessage") {
				const Message = Wave6CallbacksArgumentOf(
					Payload,
					1,
					"message",
				);

				Browsers.$onCDPSessionMessage(SessionId, Message);
			} else {
				Browsers.$onCDPSessionClosed(SessionId);
			}

			return undefined;
		},
	};
}

/** Builds one debug-visualizer notification route. */
function Wave6CallbacksVisualizerNotificationRoute(
	Method: string,
	Read: (Payload: any) => any,
): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostDebugService",

		Run: async (Payload: any, State: ReverseState) => {
			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug[Method](Read(Payload));

			return undefined;
		},
	};
}

/** Builds the `ExtHostDebugService.$provideDebugVisualizers` request route. */
function Wave6CallbacksProvideVisualizersRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$provideDebugVisualizers",

		Shape: "ExtHostDebugService",

		Run: async (Payload: any, State: ReverseState) => {
			const ExtensionId = Wave6CallbacksTextOf(
				Wave6CallbacksArgumentOf(Payload, 0, "extensionId"),
			);

			const Id = Wave6CallbacksTextOf(
				Wave6CallbacksArgumentOf(Payload, 1, "id"),
			);

			const Context =
				Wave6CallbacksArgumentOf(Payload, 2, "context") ?? {};

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugVisualizers(
				ExtensionId,
				Id,
				Context,
				CancellationTokenStub,
			);
		},
	};
}

/** Builds the `ExtHostDebugService.$resolveDebugVisualizer` request route. */
function Wave6CallbacksResolveVisualizerRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$resolveDebugVisualizer",

		Shape: "ExtHostDebugService",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = Wave6CallbacksArgumentOf(Payload, 0, "id");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugVisualizer(Id, CancellationTokenStub);
		},
	};
}

/** Builds a two-argument visualizer tree request route. */
function Wave6CallbacksVisualizerTreeRoute(
	Method: string,
	FirstKey: string,
): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: Method,

		Shape: "ExtHostDebugService",

		Run: async (Payload: any, State: ReverseState) => {
			const First = Wave6CallbacksArgumentOf(Payload, 0, FirstKey);

			const Second = Wave6CallbacksArgumentOf(Payload, 1, "element");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug[Method](First, Second);
		},
	};
}

/** Builds the `ExtHostDebugService.$editVisualizerTreeItem` request route. */
function Wave6CallbacksEditVisualizerRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$editVisualizerTreeItem",

		Shape: "ExtHostDebugService",

		Run: async (Payload: any, State: ReverseState) => {
			const Element = Wave6CallbacksArgumentOf(Payload, 0, "element");

			const Value = Wave6CallbacksArgumentOf(Payload, 1, "value");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$editVisualizerTreeItem(Element, Value);
		},
	};
}

/** Reads the workspace-folder URI argument for an edit-session route. */
function Wave6CallbacksWorkspaceFolderOf(Payload: any): any {
	const Raw =
		Wave6CallbacksArgumentOf(Payload, 0, "workspaceFolder") ??
		Wave6CallbacksArgumentOf(Payload, 0, "folder") ??
		Wave6CallbacksArgumentOf(Payload, 0, "uri") ??
		(Array.isArray(Payload) ? Payload[0] : Payload);

	return NormalizeUri(Raw);
}

/** Builds the `ExtHostWorkspace.$getEditSessionIdentifier` request route. */
function Wave6CallbacksEditSessionIdentifierRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$getEditSessionIdentifier",

		Shape: "ExtHostWorkspace",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = Wave6CallbacksWorkspaceFolderOf(Payload);

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$getEditSessionIdentifier(
				Folder,
				CancellationTokenStub,
			);
		},
	};
}

/** Builds the `ExtHostWorkspace.$provideEditSessionIdentityMatch` route. */
function Wave6CallbacksEditSessionMatchRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$provideEditSessionIdentityMatch",

		Shape: "ExtHostWorkspace",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = Wave6CallbacksWorkspaceFolderOf(Payload);

			const Identity1 = Wave6CallbacksArgumentOf(
				Payload,
				1,
				"identity1",
			);

			const Identity2 = Wave6CallbacksArgumentOf(
				Payload,
				2,
				"identity2",
			);

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$provideEditSessionIdentityMatch(
				Folder,
				Identity1,
				Identity2,
				CancellationTokenStub,
			);
		},
	};
}

/** Builds the `ExtHostWorkspace.$onWillCreateEditSessionIdentity` route. */
function Wave6CallbacksWillCreateEditSessionRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$onWillCreateEditSessionIdentity",

		Shape: "ExtHostWorkspace",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = Wave6CallbacksWorkspaceFolderOf(Payload);

			const RawTimeout = Wave6CallbacksArgumentOf(
				Payload,
				1,
				"timeout",
			);

			const Timeout =
				typeof RawTimeout === "number" && Number.isFinite(RawTimeout)
					? RawTimeout
					: 10_000;

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$onWillCreateEditSessionIdentity(
				Folder,
				CancellationTokenStub,
				Timeout,
			);
		},
	};
}

/** Wave 6 reverse notifications for the grouped ext-host callbacks. */
const Wave6CallbackNotificationRoutes: Record<string, ReverseRoute> = {
	"$acceptValue": Wave6CallbacksAcceptValueRoute(),

	"ExtHostStorage$acceptValue": Wave6CallbacksAcceptValueRoute(),

	"$initializeTelemetryLevel": Wave6CallbacksInitializeTelemetryRoute(),

	"ExtHostTelemetry$initializeTelemetryLevel":
		Wave6CallbacksInitializeTelemetryRoute(),

	"$onDidChangeTelemetryLevel": Wave6CallbacksTelemetryLevelRoute(),

	"ExtHostTelemetry$onDidChangeTelemetryLevel":
		Wave6CallbacksTelemetryLevelRoute(),

	"$closeTunnel": Wave6CallbacksCloseTunnelRoute(),

	"ExtHostTunnelService$closeTunnel": Wave6CallbacksCloseTunnelRoute(),

	"$onDidTunnelsChange": Wave6CallbacksTunnelsChangedRoute(),

	"ExtHostTunnelService$onDidTunnelsChange":
		Wave6CallbacksTunnelsChangedRoute(),

	"$registerCandidateFinder": Wave6CallbacksCandidateFinderRoute(),

	"ExtHostTunnelService$registerCandidateFinder":
		Wave6CallbacksCandidateFinderRoute(),

	"ExtHostBrowsers$onDidOpenBrowserTab": Wave6CallbacksBrowserTabRoute(
		"$onDidOpenBrowserTab",

		(Payload: any) => Wave6CallbacksTabDtoOf(Payload),
	),

	"ExtHostBrowsers$onDidChangeBrowserTabState":
		Wave6CallbacksBrowserTabRoute(
			"$onDidChangeBrowserTabState",

			(Payload: any) => Wave6CallbacksTabDtoOf(Payload),
		),

	"ExtHostBrowsers$onDidCloseBrowserTab": Wave6CallbacksBrowserTabRoute(
		"$onDidCloseBrowserTab",

		(Payload: any) =>
			Wave6CallbacksTextOf(
				Wave6CallbacksArgumentOf(Payload, 0, "browserId") ??
					Wave6CallbacksArgumentOf(Payload, 0, "id") ??
					(Array.isArray(Payload) ? Payload[0] : Payload),
			),
	),

	"ExtHostBrowsers$onDidChangeActiveBrowserTab":
		Wave6CallbacksBrowserTabRoute(
			"$onDidChangeActiveBrowserTab",

			(Payload: any) => {
				const Raw =
					Wave6CallbacksArgumentOf(Payload, 0, "browserId") ??
					Wave6CallbacksArgumentOf(Payload, 0, "id") ??
					(Array.isArray(Payload) ? Payload[0] : Payload);

				if (Raw === null || Raw === undefined || Raw === "") {
					return undefined;
				}

				return Wave6CallbacksTextOf(Raw);
			},
		),

	"ExtHostBrowsers$onCDPSessionMessage": Wave6CallbacksCdpRoute(
		"$onCDPSessionMessage",
	),

	"ExtHostBrowsers$onCDPSessionClosed": Wave6CallbacksCdpRoute(
		"$onCDPSessionClosed",
	),

	"ExtHostDebugService$executeDebugVisualizerCommand":
		Wave6CallbacksVisualizerNotificationRoute(
			"$executeDebugVisualizerCommand",

			(Payload: any) =>
				Wave6CallbacksArgumentOf(Payload, 0, "id"),
		),

	"ExtHostDebugService$disposeDebugVisualizers":
		Wave6CallbacksVisualizerNotificationRoute(
			"$disposeDebugVisualizers",

			(Payload: any) =>
				Wave6CallbacksArrayOf(
					Wave6CallbacksArgumentOf(Payload, 0, "ids"),
				),
		),

	"ExtHostDebugService$disposeVisualizedTree":
		Wave6CallbacksVisualizerNotificationRoute(
			"$disposeVisualizedTree",

			(Payload: any) =>
				Wave6CallbacksArgumentOf(Payload, 0, "element"),
		),
};

/** Wave 6 reverse requests for the grouped ext-host callbacks. */
const Wave6CallbackRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostTunnelService$providePortAttributes": {
		Kind: "Request",

		Proxy: "$providePortAttributes",

		Shape: "ExtHostTunnelService",

		Run: async (Payload: any, State: ReverseState) => {
			const Handles = Wave6CallbacksArrayOf(
				Wave6CallbacksArgumentOf(Payload, 0, "handles"),
			);

			const Ports = Wave6CallbacksArrayOf(
				Wave6CallbacksArgumentOf(Payload, 1, "ports"),
			);

			const Pid = Wave6CallbacksArgumentOf(Payload, 2, "pid");

			const CommandLine = Wave6CallbacksArgumentOf(
				Payload,
				3,
				"commandLine",
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$providePortAttributes(
				Handles,
				Ports,
				Pid,
				CommandLine,
				CancellationTokenStub,
			);
		},
	},

	"ExtHostTunnelService$applyCandidateFilter": {
		Kind: "Request",

		Proxy: "$applyCandidateFilter",

		Shape: "ExtHostTunnelService",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Wave6CallbacksArgumentOf(Payload, 0, "candidates");

			const Candidates = Array.isArray(Payload)
				? Payload
				: Wave6CallbacksArrayOf(Raw ?? Payload);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$applyCandidateFilter(Candidates);
		},
	},

	"ExtHostDebugService$provideDebugVisualizers":
		Wave6CallbacksProvideVisualizersRoute(),

	"ExtHostDebugService$resolveDebugVisualizer":
		Wave6CallbacksResolveVisualizerRoute(),

	"ExtHostDebugService$getVisualizerTreeItem":
		Wave6CallbacksVisualizerTreeRoute("$getVisualizerTreeItem", "treeId"),

	"ExtHostDebugService$getVisualizerTreeItemChildren":
		Wave6CallbacksVisualizerTreeRoute(
			"$getVisualizerTreeItemChildren",

			"treeId",
		),

	"ExtHostDebugService$editVisualizerTreeItem":
		Wave6CallbacksEditVisualizerRoute(),

	"ExtHostWorkspace$getEditSessionIdentifier":
		Wave6CallbacksEditSessionIdentifierRoute(),

	"ExtHostWorkspace$provideEditSessionIdentityMatch":
		Wave6CallbacksEditSessionMatchRoute(),

	"ExtHostWorkspace$onWillCreateEditSessionIdentity":
		Wave6CallbacksWillCreateEditSessionRoute(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave6CallbackNotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave6CallbackRequestRoutes,
);

// =========================================================================
// Wave 6: language-model chat model/access notifications and tool-list
// notifications (task-74).
//
// Contract:
// - `ExtHostChatProvider$onChatModelsChange` (notification) ->
//   `ExtHostLanguageModels.$onChatModelsChange()`, which fires the ext host's
//   `onDidChangeProviders` event (`vscode.lm.onDidChangeChatModels`). Mountain
//   sends it from `registerLanguageModelProvider` and `onLMProviderChange`.
//   `ExtHostChatProvider` is the runtime `ExtHostContext` key that
//   `extHost.api.impl.js` binds to the `ExtHostLanguageModels` instance
//   (`ExtHostContext.ExtHostChatProvider`); the compiled
//   `extHost.protocol.js` has no `ExtHostLanguageModels` proxy key.
// - `ExtHostChatProvider$updateModelAccesslist` (notification) ->
//   `ExtHostLanguageModels.$updateModelAccesslist(data)` where `data` is an
//   array of `{ from, to, enabled }`; `from`/`to` are normalized to the
//   ext-host `ExtensionIdentifier` record `{ value, _lower }` so
//   `ExtensionIdentifierMap`/`Set` lookups work. Mountain sends it from
//   `selectChatModels` when a stored internal auth session exists for the
//   provider extension.
// - `ExtHostLanguageModelTools$onDidChangeTools` (notification) ->
//   `ExtHostLanguageModelTools.$onDidChangeTools(tools)`, the vanilla
//   `getToolDtos()` array shape (`id`, `displayName`, `modelDescription`,
//   `inputSchema`, `tags`, `fullReferenceName`, `source`, ...). Mountain sends
//   it after `registerTool`/`registerToolWithDefinition`/`unregisterTool`.
// - The chat streaming routes (`$startChatRequest`, `$acceptResponsePart`,
//   `$acceptResponseDone`, `$provideLanguageModelChatInfo`,
//   `$provideTokenLength`, `$isFileIgnored`, `$cancelLanguageModelChatRequest`)
//   already exist in the Wave 5 section; the chat request state machine is
//   `started -> streaming -> done | errored | cancelled`.
//
// Limits:
// - `$onChatModelsChange` carries no model list; the ext host re-pulls through
//   `$provideLanguageModelChatInfo`/`$selectChatModels` when it needs data.
// - `$updateModelAccesslist` only reflects sessions stored in Mountain's
//   authentication registry; authentication-access-service changes have no
//   reverse source yet.
// =========================================================================

/** Reads one positional or named Wave 6 LM argument. */
function Wave6LMArgumentOf(Payload: any, Index: number, Key: string): any {
	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Normalizes an extension identifier to the ext-host `{ value, _lower }` record. */
function Wave6LMIdentifierOf(Value: any): any {
	if (typeof Value === "string") {
		return { _lower: Value.toLowerCase(), value: Value };
	}

	if (Value && typeof Value === "object") {
		const Text = String(
			Value.value ??
				Value.Value ??
				Value.id ??
				Value.identifier?.value ??
				"",
		);

		return {
			...Value,

			_lower: String(Value._lower ?? Text.toLowerCase()),

			value: Text,
		};
	}

	return Value;
}

/** Normalizes one `{ from, to, enabled }` access-list entry. */
function Wave6LMAccessEntryOf(Entry: any): any {
	if (!Entry || typeof Entry !== "object") return Entry;

	return {
		...Entry,

		enabled: Entry.enabled ?? Entry.Enabled ?? false,

		from: Wave6LMIdentifierOf(Entry.from ?? Entry.From),

		to: Wave6LMIdentifierOf(Entry.to ?? Entry.To),
	};
}

/** Normalizes the `$updateModelAccesslist` payload into the entry array. */
function Wave6LMAccessListOf(Payload: any): any[] {
	if (Array.isArray(Payload)) {
		return Payload.length === 1 && Array.isArray(Payload[0])
			? Payload[0]
			: Payload;
	}

	const Raw = Wave6LMArgumentOf(Payload, 0, "data") ?? Payload?.value;

	return Array.isArray(Raw) ? Raw : [];
}

/** Wave 6 LM notification routes (model list, access list, tool list). */
const Wave6LMNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostChatProvider$onChatModelsChange": {
		Kind: "Notification",

		Proxy: "$onChatModelsChange",

		Shape: "ExtHostChatProvider",

		Run: async (_Payload: any, State: ReverseState) => {
			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$onChatModelsChange();

			return undefined;
		},
	},

	"ExtHostChatProvider$updateModelAccesslist": {
		Kind: "Notification",

		Proxy: "$updateModelAccesslist",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const Entries = Wave6LMAccessListOf(Payload).map(
				Wave6LMAccessEntryOf,
			);

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$updateModelAccesslist(Entries);

			return undefined;
		},
	},

	"ExtHostLanguageModelTools$onDidChangeTools": {
		Kind: "Notification",

		Proxy: "$onDidChangeTools",

		Shape: "ExtHostLanguageModelTools",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolsRaw = Array.isArray(Payload)
				? Payload.length === 1 && Array.isArray(Payload[0])
					? Payload[0]
					: Payload
				: (Payload?.tools ?? Payload?.value);

			const Tools = Array.isArray(ToolsRaw) ? ToolsRaw : [];

			const ToolService = ProxyOf(
				State,
				"ExtHostLanguageModelTools",
			);

			await ToolService.$onDidChangeTools(Tools);

			return undefined;
		},
	},
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave6LMNotificationRoutes,
);

// ============================================================================
// BEGIN Wave6 language-feature resolve/release and inline-completion lifecycle
// ============================================================================

/**
 * Forwards one two-phase resolve call to `ExtHostLanguageFeatures`. Mountain
 * sends `[handle, idOrSymbol]`; the extHost method is
 * `$resolve*(handle, idOrSymbol, token)`.
 */
function Wave6LifecycleResolveRoute(Method: string): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: Method,

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			return Target[Method](
				Handle,

				...Args.slice(1),

				CancellationTokenStub,
			);
		},
	};
}

/**
 * Forwards one `$release*` notification to `ExtHostLanguageFeatures`. Mountain
 * sends `[handle, id]`; the extHost method is `$release*(handle, id)`.
 */
function Wave6LifecycleReleaseRoute(Method: string): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			await Target[Method](Handle, Args[1]);

			return undefined;
		},
	};
}

/**
 * Forwards one `$handleInlineCompletion*` / `$freeInlineCompletionsList`
 * notification to `ExtHostLanguageFeatures`. Mountain sends the exact
 * positional arguments after the handle, which the route splices through.
 */
function Wave6LifecycleInlineRoute(Method: string): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: Method,

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			await Target[Method](Handle, ...Args.slice(1));

			return undefined;
		},
	};
}

/** Wave 6 resolve requests, keyed by the extHost method name. */
const Wave6LifecycleRequestRoutes: Record<string, ReverseRoute> = {
	"$resolveCompletionItem": Wave6LifecycleResolveRoute(
		"$resolveCompletionItem",
	),

	"$resolveCodeAction": Wave6LifecycleResolveRoute("$resolveCodeAction"),

	"$resolveInlayHint": Wave6LifecycleResolveRoute("$resolveInlayHint"),

	"$resolveDocumentLink": Wave6LifecycleResolveRoute("$resolveDocumentLink"),

	"$resolveWorkspaceSymbol": Wave6LifecycleResolveRoute(
		"$resolveWorkspaceSymbol",
	),

	"$resolvePasteEdit": Wave6LifecycleResolveRoute("$resolvePasteEdit"),

	"$resolveDropEdit": Wave6LifecycleResolveRoute("$resolveDropEdit"),

	"$resolveCodeLens": Wave6LifecycleResolveRoute("$resolveCodeLens"),
};

/** Wave 6 release and inline-completion lifecycle notifications. */
const Wave6LifecycleNotificationRoutes: Record<string, ReverseRoute> = {
	"$releaseCompletionItems": Wave6LifecycleReleaseRoute(
		"$releaseCompletionItems",
	),

	"$releaseCodeActions": Wave6LifecycleReleaseRoute("$releaseCodeActions"),

	"$releaseInlayHints": Wave6LifecycleReleaseRoute("$releaseInlayHints"),

	"$releaseDocumentLinks": Wave6LifecycleReleaseRoute(
		"$releaseDocumentLinks",
	),

	"$releaseWorkspaceSymbols": Wave6LifecycleReleaseRoute(
		"$releaseWorkspaceSymbols",
	),

	"$releasePasteEdits": Wave6LifecycleReleaseRoute("$releasePasteEdits"),

	"$releaseDocumentOnDropEdits": Wave6LifecycleReleaseRoute(
		"$releaseDocumentOnDropEdits",
	),

	"$releaseCodeLenses": Wave6LifecycleReleaseRoute("$releaseCodeLenses"),

	"$releaseHover": Wave6LifecycleReleaseRoute("$releaseHover"),

	"$releaseSignatureHelp": Wave6LifecycleReleaseRoute(
		"$releaseSignatureHelp",
	),

	"$releaseDocumentSemanticTokens": Wave6LifecycleReleaseRoute(
		"$releaseDocumentSemanticTokens",
	),

	"$releaseCallHierarchy": Wave6LifecycleReleaseRoute(
		"$releaseCallHierarchy",
	),

	"$releaseTypeHierarchy": Wave6LifecycleReleaseRoute(
		"$releaseTypeHierarchy",
	),

	"$handleInlineCompletionDidShow": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionDidShow",
	),

	"$handleInlineCompletionPartialAccept": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionPartialAccept",
	),

	"$handleInlineCompletionEndOfLifetime": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionEndOfLifetime",
	),

	"$handleInlineCompletionRejection": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionRejection",
	),

	"$freeInlineCompletionsList": Wave6LifecycleInlineRoute(
		"$freeInlineCompletionsList",
	),

	"$handleInlineCompletionSetCurrentModelId": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionSetCurrentModelId",
	),

	"$handleInlineCompletionSetProviderOption": Wave6LifecycleInlineRoute(
		"$handleInlineCompletionSetProviderOption",
	),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave6LifecycleRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave6LifecycleNotificationRoutes,
);

// ============================================================================
// END Wave6 language-feature resolve/release and inline-completion lifecycle
// ============================================================================

// =========================================================================
// Wave 6: workspace-trust notifications and MCP state routes
// (wave6-auth-terminal-mcp, task-75).
//
// - `$onDidGrantWorkspaceTrust` / `$onDidChangeWorkspaceTrustedFolders` map
//   Mountain's `WorkspaceProvider` trust transitions to
//   `ExtHostWorkspace.$onDidGrantWorkspaceTrust()` and
//   `ExtHostWorkspace.$onDidChangeWorkspaceTrustedFolders()` so extensions'
//   `workspace.onDidGrantWorkspaceTrust` /
//   `workspace.onDidChangeWorkspaceTrustedFolders` listeners fire.
// - `$onDidChangeMcpServerDefinitions` forwards Mountain's
//   `upsertMcpCollection`/`deleteMcpCollection` definition snapshots
//   (`{ servers }` or a bare array) to
//   `ExtHostMcp.$onDidChangeMcpServerDefinitions(servers)`.
// - `$resolveMcpLaunch` (request) calls
//   `ExtHostMcp.$resolveMcpLaunch(collectionId, label)`; `$sendMessage` and
//   `$stopMcp` (notifications) call the matching `ExtHostMcp` methods. Mountain
//   does not start MCP servers, so these are state-only routes reachable from
//   Mountain/Sky; they never launch a transport.
// - Payloads accept positional arrays and named object fields; the
//   `ExtHost<Shape>$<method>` aliases mirror the unprefixed keys.
// =========================================================================

/** Reads a positional or named argument for one Wave 6 route payload. */
function Wave6AuthArgumentOf(Payload: any, Index: number, Key: string): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Normalizes an MCP definition payload to its `servers` array. */
function Wave6AuthMcpServersOf(Payload: any): any[] {
	if (Array.isArray(Payload)) return Payload;

	if (
		Payload &&
		typeof Payload === "object" &&
		Array.isArray(Payload.servers)
	) {
		return Payload.servers;
	}

	return [];
}

/** Wave 6 workspace-trust and MCP notification routes. */
const Wave6AuthTrustMcpNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidGrantWorkspaceTrust: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidGrantWorkspaceTrust",

		() => [],
	),

	"ExtHostWorkspace$onDidGrantWorkspaceTrust": CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidGrantWorkspaceTrust",

		() => [],
	),

	$onDidChangeWorkspaceTrustedFolders: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidChangeWorkspaceTrustedFolders",

		() => [],
	),

	"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders": CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidChangeWorkspaceTrustedFolders",

		() => [],
	),

	$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [Wave6AuthMcpServersOf(Payload)],
	),

	"ExtHostMcp$onDidChangeMcpServerDefinitions": CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [Wave6AuthMcpServersOf(Payload)],
	),

	$sendMessage: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$sendMessage",

		(Payload: any) => [
			Wave6AuthArgumentOf(Payload, 0, "id"),

			Wave6AuthArgumentOf(Payload, 1, "message"),
		],
	),

	"ExtHostMcp$sendMessage": CallRoute(
		"Notification",

		"ExtHostMcp",

		"$sendMessage",

		(Payload: any) => [
			Wave6AuthArgumentOf(Payload, 0, "id"),

			Wave6AuthArgumentOf(Payload, 1, "message"),
		],
	),

	$stopMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [Wave6AuthArgumentOf(Payload, 0, "id")],
	),

	"ExtHostMcp$stopMcp": CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [Wave6AuthArgumentOf(Payload, 0, "id")],
	),
};

/** Wave 6 MCP launch-resolution request routes. */
const Wave6AuthTrustMcpRequestRoutes: Record<string, ReverseRoute> = {
	$resolveMcpLaunch: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			Wave6AuthArgumentOf(Payload, 0, "collectionId"),

			Wave6AuthArgumentOf(Payload, 1, "label"),
		],
	),

	"ExtHostMcp$resolveMcpLaunch": CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			Wave6AuthArgumentOf(Payload, 0, "collectionId"),

			Wave6AuthArgumentOf(Payload, 1, "label"),
		],
	),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave6AuthTrustMcpRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave6AuthTrustMcpNotificationRoutes,
);

// =========================================================================
// Wave 7: LM binary data-part buffers and notebook serializer/status-bar
// reverse routes (wave7-lm-notebook, task-85).
//
// Contract:
// - Chat streaming (`ExtHostChatProvider$startChatRequest`,
//   `ExtHostChatProvider$acceptResponsePart`) carries `VSBuffer` data parts
//   across the JSON/gRPC boundary as base64 `{ buffer: "<base64>" }` records
//   (Cocoon Relay encodes them with `EncodeChatBuffers`). The overrides below
//   revive every `data`/`valueBytes` payload into a real Rest `VSBuffer` and
//   wrap the enclosing value in `SerializableObjectWithBuffers`, so the
//   ext-host `RPCProtocol` serializes them as
//   `ArgType.SerializedObjectWithBuffers` and the extension receives real
//   `VSBuffer`/`Uint8Array` data parts. Decoding also accepts raw base64
//   strings, byte arrays, numeric-key byte maps (the JSON.stringify form of a
//   `Uint8Array`) and VSBuffer-like records, so an un-encoded legacy sender
//   still round-trips.
// - Notebook serializer routes:
//   `ExtHostNotebook$dataToNotebook(handle, bytes, token)` calls
//   `ExtHostNotebook.$dataToNotebook(handle, VSBuffer(bytes), token)`; the
//   reply `SerializableObjectWithBuffers(NotebookData)` is normalized to
//   JSON-safe `{ cells, metadata }` where every output item's `valueBytes` is
//   `{ buffer: "<base64>" }`.
//   `ExtHostNotebook$notebookToData(handle, data, token)` calls
//   `ExtHostNotebook.$notebookToData(handle,
//   SerializableObjectWithBuffers(normalizedData), token)`; each output item's
//   `value` (base64 or text) or `valueBytes` is normalized to a `VSBuffer`
//   under `valueBytes`, and the returned `VSBuffer` is answered as
//   `{ buffer: "<base64>" }`.
//   `ExtHostNotebook$provideNotebookCellStatusBarItems(handle, uri, index,
//   token)` forwards the cell status-bar pull; the reply is `{ cacheId, items }`
//   or `undefined`; `ExtHostNotebook$releaseNotebookCellStatusBarItems(cacheId)`
//   forwards the cache release notification.
//   Sky/legacy aliases `notebook.dataToNotebook`, `notebook.notebookToData`,
//   `notebook.provideNotebookCellStatusBarItems` and
//   `notebook.releaseNotebookCellStatusBarItems` share the same route bodies.
// - `ExtHostNotebook$acceptDocumentAndEditorsDelta` (and its unprefixed
//   `$acceptDocumentAndEditorsDelta` alias) revives each `addedDocuments`
//   cell output item's `valueBytes`/`value` into a `VSBuffer` and wraps the
//   delta in `SerializableObjectWithBuffers`, so `onDidOpenNotebookDocument`
//   cells expose `Uint8Array` output data.
// State machine: PartCaptured -> BufferEncoded -> BufferRevived ->
// PartDelivered; NotebookBytesRead -> DataToNotebook -> CellsNormalized ->
// StatusBarProvided.
//
// Limits:
// - The wrapper/VSBuffer classes load from the same Rest output module the
//   hosted `RPCProtocol` imports; when the module is unavailable the plain
//   `{ value }` shape is used and nested buffers degrade to plain records.
// - Only `type === "data"` parts (and image-url values carrying
//   `mimeType` + `data`) are revived as chat binary parts; unknown part types
//   are forwarded untouched.
// - Serializer selection, file-byte reads and status-bar provider matching
//   live in Mountain; these routes only marshal the ext-host calls.
// =========================================================================

/** Loads the Rest output's `SerializableObjectWithBuffers` wrapper class. */
let Wave7SerializableWrapperPromise: Promise<any> | undefined;

function Wave7LoadSerializableWrapper(): Promise<any> {

	if (!Wave7SerializableWrapperPromise) {
		Wave7SerializableWrapperPromise = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				const Module = await import(
					pathToFileURL(
						path.join(
							Root,

							"vs/workbench/services/extensions/common/proxyIdentifier.js",
						),
					).href
				);

				return Module?.SerializableObjectWithBuffers;
			} catch {
				return undefined;
			}
		})();
	}

	return Wave7SerializableWrapperPromise;
}

/** Wraps `Value` in the ext-host `SerializableObjectWithBuffers` when loadable. */
async function Wave7WrapSerializable(Value: any): Promise<any> {

	const Ctor = await Wave7LoadSerializableWrapper();

	if (Ctor) {
		try {
			return new Ctor(Value);
		} catch {
			/* fall through to the plain envelope */
		}
	}

	return { value: Value };
}

/**
 * Decodes one base64 / byte-array / VSBuffer-like value into bytes.
 * Strings that are not valid padded base64 are treated as UTF-8 text.
 */
function Wave7BytesOf(Value: any): Uint8Array | undefined {
	if (Value === null || Value === undefined) return undefined;

	if (typeof Value === "string") {
		const Compact = Value.replace(/\s+/g, "");

		if (
			Compact.length > 0 &&
			Compact.length % 4 === 0 &&
			/^[A-Za-z0-9+/]+={0,2}$/.test(Compact)
		) {
			try {
				return new Uint8Array(Buffer.from(Compact, "base64"));
			} catch {
				/* fall through to text */
			}
		}

		return new TextEncoder().encode(Value);
	}

	if (Value instanceof Uint8Array) return Value;

	if (
		typeof ArrayBuffer !== "undefined" &&
		Value instanceof ArrayBuffer
	) {
		return new Uint8Array(Value);
	}

	if (ArrayBuffer.isView(Value)) {
		return new Uint8Array(
			Value.buffer,

			Value.byteOffset,

			Value.byteLength,
		);
	}

	if (Array.isArray(Value)) {
		if (Value.every((Each: any) => typeof Each === "number")) {
			return Uint8Array.from(
				Value.map((Each: any) => Number(Each) & 0xff),
			);
		}

		return undefined;
	}

	if (typeof Value === "object") {
		const Keys = Object.keys(Value);

		// JSON.stringify(Uint8Array) produces {"0":n,"1":n,...}.
		if (
			Keys.length > 0 &&
			Keys.every(
				(Key) =>
					/^\d+$/.test(Key) && typeof Value[Key] === "number",
			)
		) {
			const Length = Math.max(...Keys.map(Number)) + 1;

			const Bytes = new Uint8Array(Length);

			for (const Key of Keys) {
				Bytes[Number(Key)] = Number(Value[Key]) & 0xff;
			}

			return Bytes;
		}

		for (const Field of [
			"buffer",
			"valueBytes",
			"ValueBytes",
			"bytes",
			"base64",
			"data",
		]) {
			if (
				Value[Field] !== undefined &&
				Value[Field] !== Value &&
				typeof Value[Field] !== "function"
			) {
				const Bytes = Wave7BytesOf(Value[Field]);

				if (Bytes) return Bytes;
			}
		}
	}

	return undefined;
}

/** Wraps one buffer-shaped value in a real ext-host `VSBuffer`. */
async function Wave7VSBufferOf(Value: any): Promise<any | undefined> {

	const Bytes = Wave7BytesOf(Value);

	if (!Bytes) return undefined;

	return WrapVSBuffer(Bytes);
}

/**
 * Recursively revives chat part buffers: a data part's `data` field (and an
 * image-url value's `data` field) becomes a `VSBuffer`.
 */
async function Wave7ReviveChatTree(Value: any): Promise<any> {
	if (Value === null || Value === undefined) return Value;

	if (Array.isArray(Value)) {
		const Out: any[] = [];

		for (const Each of Value) {
			Out.push(await Wave7ReviveChatTree(Each));
		}

		return Out;
	}

	if (typeof Value !== "object") return Value;

	if (Value.constructor?.name === "VSBuffer") return Value;

	if (
		Value.buffer instanceof Uint8Array &&
		typeof Value.byteLength === "number" &&
		Object.keys(Value).length <= 2
	) {
		const Buffer = await Wave7VSBufferOf(Value);

		return Buffer ?? Value;
	}

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Value)) {
		if (
			Key === "data" &&
			(Value.type === "data" ||
				(Value.mimeType !== undefined &&
					Value.mimeType !== null))
		) {
			const Buffer = await Wave7VSBufferOf(Field);

			Out[Key] = Buffer ?? Field;
		} else {
			Out[Key] = await Wave7ReviveChatTree(Field);
		}
	}

	return Out;
}

/**
 * Normalizes one notebook output item: `valueBytes`/`value` becomes a
 * `VSBuffer` under `valueBytes` (the ext-host `NotebookCellOutputItem.to`
 * shape), dropping the textual `value` alias.
 */
async function Wave7NormalizeNotebookItem(Item: any): Promise<any> {
	if (!Item || typeof Item !== "object") return Item;

	const Out: Record<string, any> = { ...Item };

	const Source =
		Item.valueBytes ??
		Item.ValueBytes ??
		Item.value ??
		Item.Value;

	if (Source !== undefined) {
		const Buffer = await Wave7VSBufferOf(Source);

		if (Buffer) {
			Out.valueBytes = Buffer;

			delete Out.value;

			delete Out.Value;

			delete Out.ValueBytes;
		}
	}

	return Out;
}

/** Normalizes a `NotebookData` payload's cells/output items in place-safe copies. */
async function Wave7NormalizeNotebookData(Data: any): Promise<any> {
	if (!Data || typeof Data !== "object") return Data;

	const Raw =
		Data.value &&
		typeof Data.value === "object" &&
		!Array.isArray(Data.cells)
			? Data.value
			: Data;

	if (!Raw || typeof Raw !== "object") return Raw;

	const Out: Record<string, any> = { ...Raw };

	if (Array.isArray(Raw.cells)) {
		Out.cells = [];

		for (const Cell of Raw.cells) {
			if (!Cell || typeof Cell !== "object") {
				Out.cells.push(Cell);

				continue;
			}

			const CellOut: Record<string, any> = { ...Cell };

			if (Array.isArray(Cell.outputs)) {
				CellOut.outputs = [];

				for (const Output of Cell.outputs) {
					if (!Output || typeof Output !== "object") {
						CellOut.outputs.push(Output);

						continue;
					}

					const OutputOut: Record<string, any> = { ...Output };

					if (Array.isArray(Output.items)) {
						OutputOut.items = [];

						for (const Item of Output.items) {
							OutputOut.items.push(
								await Wave7NormalizeNotebookItem(Item),
							);
						}
					}

					CellOut.outputs.push(OutputOut);
				}
			}

			Out.cells.push(CellOut);
		}
	}

	return Out;
}

/** Normalizes the `addedDocuments` cells of a document/editors delta. */
async function Wave7NormalizeNotebookDelta(Delta: any): Promise<any> {
	if (!Delta || typeof Delta !== "object") return Delta;

	if (Array.isArray(Delta.addedDocuments)) {
		const Out: Record<string, any> = { ...Delta };

		Out.addedDocuments = [];

		for (const Document of Delta.addedDocuments) {
			Out.addedDocuments.push(
				await Wave7NormalizeNotebookData(Document),
			);
		}

		return Out;
	}

	if (Array.isArray(Delta.cells)) {
		return Wave7NormalizeNotebookData(Delta);
	}

	return Delta;
}

/** Converts a reply containing `VSBuffer` instances into JSON-safe records. */
function Wave7JsonSafe(Value: any, Depth = 0): any {
	if (Value === null || Value === undefined) return Value;

	if (typeof Value !== "object") return Value;

	if (Value instanceof Uint8Array) {
		return { buffer: Buffer.from(Value).toString("base64") };
	}

	if (
		Value.buffer instanceof Uint8Array &&
		typeof Value.byteLength === "number"
	) {
		return EncodeBufferReply(Value);
	}

	if (Array.isArray(Value)) {
		return Value.map((Each) => Wave7JsonSafe(Each, Depth + 1));
	}

	if (Depth > 24) return Value;

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Value)) {
		Out[Key] = Wave7JsonSafe(Field, Depth + 1);
	}

	return Out;
}

/** Wave 7 LM binary-buffer and notebook serializer request routes. */
const Wave7LMNotebookRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostChatProvider$startChatRequest": {
		Kind: "Request",

		Proxy: "$startChatRequest",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelId = Wave5ArgumentOf(Payload, 0, "modelId") ?? "";

			const RequestId = Wave5ArgumentOf(Payload, 1, "requestId") ?? 0;

			const From = Wave5ArgumentOf(Payload, 2, "from");

			const MessagesRaw = Wave5ArgumentOf(Payload, 3, "messages");

			const RawValue =
				MessagesRaw &&
				typeof MessagesRaw === "object" &&
				"value" in MessagesRaw
					? MessagesRaw.value
					: Wave5ArrayOf(MessagesRaw);

			const Revived = await Wave7ReviveChatTree(RawValue);

			const Messages = await Wave7WrapSerializable(Revived);

			const Options = Wave5ArgumentOf(Payload, 4, "options") ?? {};

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$startChatRequest(
				ModelId,

				RequestId,

				From,

				Messages,

				Options,

				CancellationTokenStub,
			);

			return undefined;
		},
	},

	"ExtHostNotebook$dataToNotebook": {
		Kind: "Request",

		Proxy: "$dataToNotebook",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$dataToNotebook",
			);

			const RawBytes =
				Wave5ArgumentOf(Payload, 1, "bytes") ??
				Wave5ArgumentOf(Payload, 1, "data");

			const Bytes = Wave7BytesOf(RawBytes) ?? new Uint8Array(0);

			const Buffer = await WrapVSBuffer(Bytes);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$dataToNotebook(
				Handle,

				Buffer,

				CancellationTokenStub,
			);

			const Reply =
				Answer &&
				typeof Answer === "object" &&
				"value" in Answer &&
				!Array.isArray(Answer.cells)
					? Answer.value
					: Answer;

			return Wave7JsonSafe(Reply);
		},
	},

	"ExtHostNotebook$notebookToData": {
		Kind: "Request",

		Proxy: "$notebookToData",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$notebookToData",
			);

			const RawData =
				Wave5ArgumentOf(Payload, 1, "data") ??
				Wave5ArgumentOf(Payload, 1, "notebookData");

			const Normalized = await Wave7NormalizeNotebookData(RawData);

			const Wrapped = await Wave7WrapSerializable(Normalized);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$notebookToData(
				Handle,

				Wrapped,

				CancellationTokenStub,
			);

			return Wave7JsonSafe(Answer);
		},
	},

	"ExtHostNotebook$provideNotebookCellStatusBarItems": {
		Kind: "Request",

		Proxy: "$provideNotebookCellStatusBarItems",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$provideNotebookCellStatusBarItems",
			);

			const UriRaw = Wave5ArgumentOf(Payload, 1, "uri");

			const Index = Wave5ArgumentOf(Payload, 2, "index") ?? 0;

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			return Notebook.$provideNotebookCellStatusBarItems(
				Handle,

				NormalizeUri(UriRaw),

				Index,

				CancellationTokenStub,
			);
		},
	},
};

/** Wave 7 LM binary-buffer and notebook delta notification routes. */
const Wave7LMNotebookNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostChatProvider$acceptResponsePart": {
		Kind: "Notification",

		Proxy: "$acceptResponsePart",

		Shape: "ExtHostChatProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId =
				Wave5ArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChunkRaw = Wave5ArgumentOf(Payload, 1, "chunk");

			const RawValue =
				ChunkRaw &&
				typeof ChunkRaw === "object" &&
				"value" in ChunkRaw
					? ChunkRaw.value
					: Wave5ArrayOf(ChunkRaw);

			const Revived = await Wave7ReviveChatTree(RawValue);

			const Chunk = await Wave7WrapSerializable(Revived);

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$acceptResponsePart(RequestId, Chunk);

			return undefined;
		},
	},

	"ExtHostNotebook$acceptDocumentAndEditorsDelta": {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Delta = Payload?.value ?? Payload;

			const Normalized = await Wave7NormalizeNotebookDelta(Delta);

			const Wrapped = await Wave7WrapSerializable(Normalized);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			await Notebook.$acceptDocumentAndEditorsDelta(Wrapped);

			return undefined;
		},
	},

	"$acceptDocumentAndEditorsDelta": {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Delta = Payload?.value ?? Payload;

			const Normalized = await Wave7NormalizeNotebookDelta(Delta);

			const Wrapped = await Wave7WrapSerializable(Normalized);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			await Notebook.$acceptDocumentAndEditorsDelta(Wrapped);

			return undefined;
		},
	},

	"ExtHostNotebook$releaseNotebookCellStatusBarItems": {
		Kind: "Notification",

		Proxy: "$releaseNotebookCellStatusBarItems",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const CacheId =
				Wave5ArgumentOf(Payload, 0, "cacheId") ??
				Payload?.cacheId ??
				"";

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			Notebook.$releaseNotebookCellStatusBarItems(CacheId);

			return undefined;
		},
	},
};

// Sky/legacy aliases for the notebook serializer and status-bar routes.
Wave7LMNotebookRequestRoutes["notebook.dataToNotebook"] =
	Wave7LMNotebookRequestRoutes["ExtHostNotebook$dataToNotebook"];

Wave7LMNotebookRequestRoutes["notebook.notebookToData"] =
	Wave7LMNotebookRequestRoutes["ExtHostNotebook$notebookToData"];

Wave7LMNotebookRequestRoutes[
	"notebook.provideNotebookCellStatusBarItems"
] =
	Wave7LMNotebookRequestRoutes[
		"ExtHostNotebook$provideNotebookCellStatusBarItems"
	];

Wave7LMNotebookNotificationRoutes[
	"notebook.releaseNotebookCellStatusBarItems"
] =
	Wave7LMNotebookNotificationRoutes[
		"ExtHostNotebook$releaseNotebookCellStatusBarItems"
	];

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave7LMNotebookRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave7LMNotebookNotificationRoutes,
);

// ============================================================================
// END Wave 7 LM binary data-part buffers and notebook serializer/status-bar
// reverse routes (wave7-lm-notebook, task-85)
// ============================================================================

// =========================================================================
// Wave 7: authentication dynamic-provider notifications and MCP transport
// routes (wave7-auth-mcp-comments, task-84).
//
// - `$onDidUnregisterAuthenticationProvider` -> ExtHostAuthentication
//   `$onDidUnregisterAuthenticationProvider(id)`; positional `[id]` or
//   `{ id | providerId }`.
// - `$onDidChangeDynamicAuthProviderTokens` -> ExtHostAuthentication
//   `$onDidChangeDynamicAuthProviderTokens(authProviderId, clientId, tokens)`;
//   positional `[authProviderId, clientId, tokens]` or
//   `{ authProviderId | providerId, clientId, tokens }`.
// - MCP transport routes match the compiled `extHostMcp.js`:
//   `$startMcp(id, { launch, defaultCwd, errorOnUserInteraction })`
//   (notification), `$substituteVariables(workspaceFolder, value)`,
//   `$expandEnvironmentVariables(launch, expansion)`,
//   `$resolveMcpPolicyVariables(values)` and
//   `$waitForInitialCollectionProviders()` (requests). `$stopMcp(id)` and
//   `$sendMessage(id, message)` already exist above as notifications and
//   `$resolveMcpLaunch(collectionId, label)` as a request.
// - Every route accepts a positional array or named object fields and has an
//   `ExtHost<Shape>$<method>` alias.
// =========================================================================

/** Reads a positional or named argument for one Wave 7 auth/MCP route. */
function Wave7AuthMcpArgumentOf(
	Payload: any,
	Index: number,
	Key: string,
): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Normalizes `$startMcp` options from `opts`/`options` or flat fields. */
function Wave7AuthMcpStartOptionsOf(Payload: any): any {
	const Explicit =
		Wave7AuthMcpArgumentOf(Payload, 1, "opts") ??
		Wave7AuthMcpArgumentOf(Payload, 1, "options");

	if (Explicit && typeof Explicit === "object" && !Array.isArray(Explicit)) {
		return Explicit;
	}

	if (Payload && typeof Payload === "object" && !Array.isArray(Payload)) {
		const Options: Record<string, any> = {};

		for (const Key of [
			"launch",
			"defaultCwd",
			"errorOnUserInteraction",
		]) {
			if (Key in Payload) Options[Key] = Payload[Key];
		}

		return Options;
	}

	return {};
}

/** Wave 7 authentication and MCP transport notification routes. */
const Wave7AuthMcpNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidUnregisterAuthenticationProvider: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "id") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "providerId"),
		],
	),

	"ExtHostAuthentication$onDidUnregisterAuthenticationProvider": CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "id") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "providerId"),
		],
	),

	$onDidChangeDynamicAuthProviderTokens: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "authProviderId") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "providerId"),

			Wave7AuthMcpArgumentOf(Payload, 1, "clientId"),

			Wave7AuthMcpArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens": CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "authProviderId") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "providerId"),

			Wave7AuthMcpArgumentOf(Payload, 1, "clientId"),

			Wave7AuthMcpArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	$startMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "id"),

			Wave7AuthMcpStartOptionsOf(Payload),
		],
	),

	"ExtHostMcp$startMcp": CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "id"),

			Wave7AuthMcpStartOptionsOf(Payload),
		],
	),
};

/** Wave 7 MCP transport request routes. */
const Wave7AuthMcpRequestRoutes: Record<string, ReverseRoute> = {
	$substituteVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$substituteVariables",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "workspaceFolder") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "folder"),

			Wave7AuthMcpArgumentOf(Payload, 1, "value") ??
				Wave7AuthMcpArgumentOf(Payload, 1, "launch"),
		],
	),

	"ExtHostMcp$substituteVariables": CallRoute(
		"Request",

		"ExtHostMcp",

		"$substituteVariables",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "workspaceFolder") ??
				Wave7AuthMcpArgumentOf(Payload, 0, "folder"),

			Wave7AuthMcpArgumentOf(Payload, 1, "value") ??
				Wave7AuthMcpArgumentOf(Payload, 1, "launch"),
		],
	),

	$expandEnvironmentVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$expandEnvironmentVariables",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "launch"),

			Wave7AuthMcpArgumentOf(Payload, 1, "expansion") ??
				Wave7AuthMcpArgumentOf(
					Payload,
					1,
					"environmentVariableExpansion",
				),
		],
	),

	"ExtHostMcp$expandEnvironmentVariables": CallRoute(
		"Request",

		"ExtHostMcp",

		"$expandEnvironmentVariables",

		(Payload: any) => [
			Wave7AuthMcpArgumentOf(Payload, 0, "launch"),

			Wave7AuthMcpArgumentOf(Payload, 1, "expansion") ??
				Wave7AuthMcpArgumentOf(
					Payload,
					1,
					"environmentVariableExpansion",
				),
		],
	),

	$resolveMcpPolicyVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpPolicyVariables",

		(Payload: any) => [
			Array.isArray(Payload) ? Payload : (Payload?.values ?? []),
		],
	),

	"ExtHostMcp$resolveMcpPolicyVariables": CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpPolicyVariables",

		(Payload: any) => [
			Array.isArray(Payload) ? Payload : (Payload?.values ?? []),
		],
	),

	$waitForInitialCollectionProviders: CallRoute(
		"Request",

		"ExtHostMcp",

		"$waitForInitialCollectionProviders",

		() => [],
	),

	"ExtHostMcp$waitForInitialCollectionProviders": CallRoute(
		"Request",

		"ExtHostMcp",

		"$waitForInitialCollectionProviders",

		() => [],
	),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave7AuthMcpRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave7AuthMcpNotificationRoutes,
);

/* ──────────────────────────────────────────────────────────────────────────
 * Wave 7 task-82: terminal provider callback senders (append-only note).
 *
 * The terminal provider routes above (`$provideLinks`, `$activateLink`,
 * `$provideTerminalCompletions`, `$provideTerminalQuickFixes`,
 * `$createContributedProfileTerminal`, `$acceptProcessAckDataEvent`,
 * `$acceptProcessRequestLatency`) keep their existing wire shapes. The
 * "have no Land sender yet" sentence in the file header is superseded:
 *
 * - Rest `CELExposeAccessor.ts` exposes `ITerminalLinkProviderService`
 *   (`TerminalLinkProvider`), `ITerminalCompletionService`
 *   (`TerminalCompletion`), `ITerminalQuickFixService` (`TerminalQuickFix`)
 *   and `ITerminalProfileService` (`TerminalProfile`) plus their `*Service`
 *   aliases.
 * - Sky `InstallProgressTerminalWorkSpace.ts` registers workbench link,
 *   completion, quick-fix and profile providers and sends `cocoon:request`
 *   `$provideLinks`, `$provideTerminalCompletions`,
 *   `$provideTerminalQuickFixes`, `$createContributedProfileTerminal` and
 *   `cocoon:notify` `$activateLink`; the custom-PTY child process forwards
 *   `acknowledgeDataEvent(charCount)` as `$acceptProcessAckDataEvent`.
 *   Provider state is refreshed from Mountain `Terminal.GetProviders`.
 * - Mountain `Environment/TerminalProvider.rs` provides validated senders
 *   (`ProvideTerminalLinks`, `ActivateTerminalLink`,
 *   `ProvideTerminalCompletions`, `ProvideTerminalQuickFixes`,
 *   `CreateContributedProfileTerminal`) reachable through the Terminal Track
 *   effect (`Terminal.Provide*` / `Terminal.ActivateLink` /
 *   `Terminal.CreateContributedProfileTerminal`), tracks the
 *   `ProviderRegistered -> Requested -> Reply -> Activated` phase and
 *   publishes the registration state through `Terminal.GetProviders`.
 * - `$acceptProcessRequestLatency` remains unsent: compiled
 *   `mainThreadTerminalService.js` has no caller for it.
 * ────────────────────────────────────────────────────────────────────────── */

// =========================================================================
// Wave 8: testing callbacks and result notifications (wave8-testing, task-91).
//
// The ext-host `ExtHostTestingShape` callbacks that the compiled
// `mainThreadTesting.js` issues are now reachable from Mountain/Sky:
//
//   - `ExtHostTesting$publishTestResults` (notification, alias
//     `test.publishTestResults`) -> `ExtHostTesting.$publishTestResults(
//     results)`. The route accepts the vanilla `ISerializedTestResults[]`
//     array (bare or `{ results }` / `{ value }` wrapped) and calls the
//     ext-host method, which replaces `this.results` and fires
//     `resultsChangedEmitter` -> `vscode.tests.onDidChangeTestResults`.
//     Mountain's `TestProvider`/`MainThreadTesting` emit this from the real
//     stored run/result state once a run is terminal (`RunStarted` ->
//     `ResultsPublished`).
//   - `ExtHostTesting$acceptDiff` (notification, alias `test.acceptDiff`) ->
//     `ExtHostTesting.$acceptDiff(diff)` with the serialized `TestsDiffOp[]`
//     (bare ops array or the `[diff]` envelope Mountain sends). Mountain
//     replays its stored diff batches when the ext host subscribes
//     (`$subscribeToDiffs`).
//   - `ExtHostTesting$disposeRun` (notification, alias `test.disposeRun`) ->
//     `ExtHostTesting.$disposeRun(runId)`. Mountain emits it for runs removed
//     by controller unregistration or finished-run pruning (`RunDisposed`).
//   - `ExtHostTesting$setDefaultRunProfiles` (notification, alias
//     `test.setDefaultRunProfiles`) -> `ExtHostTesting.$setDefaultRunProfiles(
//     profiles)` with `{ [controllerId]: profileId[] }` built from the
//     published profiles marked `isDefault`.
//   - `ExtHostTesting$cancelExtensionTestRun` (notification, alias
//     `test.cancelExtensionTestRun`) -> `ExtHostTesting.$cancelExtensionTestRun(
//     runId, taskId)`; `null`/empty ids become `undefined` so the ext host
//     cancels all runs (`Cancelled` branch). Sky's `InstallTests` forwards the
//     workbench `onDidCancelTestRun` event.
//   - `ExtHostTesting$provideTestFollowups` (request, alias
//     `test.provideTestFollowups`) -> `ExtHostTesting.$provideTestFollowups(req,
//     CancellationTokenStub)`; a missing request rejects with
//     `Cocoon:Reverse:MissingTestFollowupRequest:...`. Sky's `InstallTests`
//     registers the workbench ext-host controller and returns the real
//     `{ title, id }` followup list.
//   - `ExtHostTesting$executeTestFollowup` (request, alias
//     `test.executeTestFollowup`) -> `ExtHostTesting.$executeTestFollowup(id)`;
//     a missing/non-numeric id rejects with
//     `Cocoon:Reverse:MissingTestFollowupId:...`.
//   - `ExtHostTesting$disposeTestFollowups` (notification, alias
//     `test.disposeTestFollowups`) -> `ExtHostTesting.$disposeTestFollowups(ids)`.
//   - `ExtHostTesting$getTestsRelatedToCode` (request, alias
//     `test.getTestsRelatedToCode`) -> `ExtHostTesting.$getTestsRelatedToCode(
//     uri, position, CancellationTokenStub)` with the URI normalized and the
//     position normalized to `{ lineNumber, column }`.
//
// Consumers:
//   - Mountain's `TestProvider`/`MainThreadTesting` emit `$publishTestResults`
//     (terminal runs), `$disposeRun` (pruned/unregistered runs),
//     `$setDefaultRunProfiles` (profile changes), `$acceptDiff` (stored diff
//     replay on `subscribeToDiffs`) and `$cancelExtensionTestRun`
//     (non-terminal runs on controller unregistration).
//   - Sky's `InstallTests` registers the workbench ext-host controller for
//     followups and related tests, forwards `onDidCancelTestRun` to
//     `$cancelExtensionTestRun`, and mirrors vanilla `MainThreadTesting` for
//     workbench-owned results: `ITestResultService.onResultsChanged`
//     `completed` -> `$publishTestResults` (runs Sky created from
//     `sky://tests/run-started` are skipped because Mountain publishes them),
//     `removed` -> `$disposeRun`, and `ITestProfileService.onDidChange` ->
//     `$setDefaultRunProfiles`.
//
// State machine: `RunStarted` (run record with real per-test results/tasks) ->
// `ResultsPublished` (`$publishTestResults` sent from those results, firing
// `onDidChangeTestResults`) -> `RunDisposed` (`$disposeRun` when the run is
// removed) or `Cancelled` (`$cancelExtensionTestRun` from the workbench).
// Invariant: every `$publishTestResults` payload is built from the stored
// `Feature.MainThread.Testing.Runs` results map and `Items` registry; no
// synthetic results are invented.
//
// Limits:
//   - The routes forward to the real ext-host proxy; they do not synthesize
//     results or followups. A failed proxy call rejects the request or is
//     logged by the caller.
//   - `$acceptDiff` replays the last stored `publishDiff` batch per controller
//     (Mountain keeps only the latest batch), not a full workbench reviver
//     diff.
//   - `$cancelExtensionTestRun` is sent directly from Sky to Cocoon (workbench
//     `onDidCancelTestRun`) and from Mountain's
//     `MainThreadTesting.unregisterTestController` for non-terminal runs;
//     Mountain has no standalone cancel command, so its run record is
//     finalized when the ext host reports `$finishedExtensionTestRun`.
// =========================================================================

/** Reads a positional or named argument for one Wave 8 testing route. */
function Wave8TestingArgumentOf(Payload: any, Index: number, Key: string): any {
	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Builds the `$provideTestFollowups` pull route. */
function Wave8TestingProvideFollowupsRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$provideTestFollowups",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const Req =
				Wave8TestingArgumentOf(Payload, 0, "req") ??
				Wave8TestingArgumentOf(Payload, 0, "request") ??
				(Array.isArray(Payload) ? undefined : Payload);

			if (!Req || typeof Req !== "object") {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingTestFollowupRequest:ExtHostTesting$provideTestFollowups",
				);
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$provideTestFollowups(Req, CancellationTokenStub);
		},
	};
}

/** Builds the `$executeTestFollowup` request route. */
function Wave8TestingExecuteFollowupRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$executeTestFollowup",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = Wave8TestingArgumentOf(Payload, 0, "id");

			if (typeof Id !== "number" || !Number.isFinite(Id)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingTestFollowupId:ExtHostTesting$executeTestFollowup",
				);
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$executeTestFollowup(Id);
		},
	};
}

/** Builds the `$getTestsRelatedToCode` request route. */
function Wave8TestingGetTestsRelatedToCodeRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$getTestsRelatedToCode",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = Wave8TestingArgumentOf(Payload, 0, "uri");

			if (UriRaw === undefined || UriRaw === null || UriRaw === "") {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:ExtHostTesting$getTestsRelatedToCode",
				);
			}

			const PositionRaw =
				Wave8TestingArgumentOf(Payload, 1, "position") ?? {};

			const Line = Number(
				PositionRaw?.lineNumber ?? PositionRaw?.line ?? 1,
			);

			const Column = Number(
				PositionRaw?.column ?? PositionRaw?.character ?? 1,
			);

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getTestsRelatedToCode(
				NormalizeUri(UriRaw),

				{
					column: Number.isFinite(Column) && Column > 0 ? Column : 1,

					lineNumber: Number.isFinite(Line) && Line > 0 ? Line : 1,
				},

				CancellationTokenStub,
			);
		},
	};
}

/** Builds the `$publishTestResults` notification route. */
function Wave8TestingPublishResultsRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$publishTestResults",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			let Results: any[] = [];

			if (Array.isArray(Payload)) {
				Results = Payload;
			} else if (Array.isArray(Payload?.results)) {
				Results = Payload.results;
			} else if (Array.isArray(Payload?.value)) {
				Results = Payload.value;
			} else if (Payload && typeof Payload === "object") {
				Results = [Payload];
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$publishTestResults(Results);

			return undefined;
		},
	};
}

/** Builds the `$acceptDiff` notification route. */
function Wave8TestingAcceptDiffRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptDiff",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw =
				Array.isArray(Payload) &&
				Payload.length === 1 &&
				Array.isArray(Payload[0])
					? Payload[0]
					: (Payload?.diff ?? Payload?.value ?? Payload);

			const Diff = Array.isArray(Raw) ? Raw : [];

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$acceptDiff(Diff);

			return undefined;
		},
	};
}

/** Builds the `$disposeRun` notification route. */
function Wave8TestingDisposeRunRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$disposeRun",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const RunId = Wave8TestingArgumentOf(Payload, 0, "runId");

			if (typeof RunId !== "string" || RunId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingRunId:ExtHostTesting$disposeRun",
				);
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			await Testing.$disposeRun(RunId);

			return undefined;
		},
	};
}

/** Builds the `$setDefaultRunProfiles` notification route. */
function Wave8TestingSetDefaultRunProfilesRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$setDefaultRunProfiles",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Wave8TestingArgumentOf(Payload, 0, "profiles");

			const Profiles =
				Raw && typeof Raw === "object" && !Array.isArray(Raw)
					? Raw
					: Payload &&
						  typeof Payload === "object" &&
						  !Array.isArray(Payload)
						? Payload
						: {};

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$setDefaultRunProfiles(Profiles);

			return undefined;
		},
	};
}

/** Builds the `$cancelExtensionTestRun` notification route. */
function Wave8TestingCancelRunRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$cancelExtensionTestRun",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			const RunRaw = Wave8TestingArgumentOf(Payload, 0, "runId");

			const TaskRaw = Wave8TestingArgumentOf(Payload, 1, "taskId");

			const RunId =
				RunRaw === null || RunRaw === undefined || RunRaw === ""
					? undefined
					: RunRaw;

			const TaskId =
				TaskRaw === null || TaskRaw === undefined || TaskRaw === ""
					? undefined
					: TaskRaw;

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$cancelExtensionTestRun(RunId, TaskId);

			return undefined;
		},
	};
}

/** Builds the `$disposeTestFollowups` notification route. */
function Wave8TestingDisposeFollowupsRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$disposeTestFollowups",

		Shape: "ExtHostTesting",

		Run: async (Payload: any, State: ReverseState) => {
			let Ids: any[] = [];

			if (Array.isArray(Payload)) {
				if (Payload.length === 1 && Array.isArray(Payload[0])) {
					Ids = Payload[0];
				} else {
					Ids = Payload.filter(
						(Each: any) => typeof Each === "number",
					);
				}
			} else if (Array.isArray(Payload?.ids)) {
				Ids = Payload.ids;
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$disposeTestFollowups(Ids);

			return undefined;
		},
	};
}

/** Wave 8 testing request routes (followup pulls and related tests). */
const Wave8TestingRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostTesting$provideTestFollowups": Wave8TestingProvideFollowupsRoute(),

	"test.provideTestFollowups": Wave8TestingProvideFollowupsRoute(),

	"ExtHostTesting$executeTestFollowup": Wave8TestingExecuteFollowupRoute(),

	"test.executeTestFollowup": Wave8TestingExecuteFollowupRoute(),

	"ExtHostTesting$getTestsRelatedToCode":
		Wave8TestingGetTestsRelatedToCodeRoute(),

	"test.getTestsRelatedToCode": Wave8TestingGetTestsRelatedToCodeRoute(),
};

/** Wave 8 testing callback notification routes. */
const Wave8TestingNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostTesting$publishTestResults": Wave8TestingPublishResultsRoute(),

	"test.publishTestResults": Wave8TestingPublishResultsRoute(),

	"ExtHostTesting$acceptDiff": Wave8TestingAcceptDiffRoute(),

	"test.acceptDiff": Wave8TestingAcceptDiffRoute(),

	"ExtHostTesting$disposeRun": Wave8TestingDisposeRunRoute(),

	"test.disposeRun": Wave8TestingDisposeRunRoute(),

	"ExtHostTesting$setDefaultRunProfiles":
		Wave8TestingSetDefaultRunProfilesRoute(),

	"test.setDefaultRunProfiles": Wave8TestingSetDefaultRunProfilesRoute(),

	"ExtHostTesting$cancelExtensionTestRun": Wave8TestingCancelRunRoute(),

	"test.cancelExtensionTestRun": Wave8TestingCancelRunRoute(),

	"ExtHostTesting$disposeTestFollowups": Wave8TestingDisposeFollowupsRoute(),

	"test.disposeTestFollowups": Wave8TestingDisposeFollowupsRoute(),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8TestingRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8TestingNotificationRoutes,
);

// ============================================================================
// Wave 8: power events and logger level (task-92)
//
// ## Contract
//
// - Power notifications (verified against compiled
//   `vs/workbench/api/common/extHostPower.js`):
//   `ExtHostPower.$onDidSuspend()`, `$onDidResume()`,
//   `$onDidChangeOnBatteryPower(isOnBattery)`,
//   `$onDidChangeThermalState(state)`, `$onDidChangeSpeedLimit(limit)`,
//   `$onWillShutdown()`, `$onDidLockScreen()` and `$onDidUnlockScreen()`.
//   Every route accepts the vanilla bare name (`$onDid...`) and the
//   `ExtHostPower$onDid...` alias (Mountain's `MainThreadServices` sender
//   spelling), with a positional array, named object fields or a bare scalar
//   payload. `ExtHostPower` is the `ExtHostContext` proxy identifier.
//   Mountain's `MainThreadServices` power monitor sends the
//   `ExtHostPower$...` aliases for battery, thermal, lock/unlock and
//   suspend/resume; `Entry::Run` calls `NotifyWillShutdown` before graceful
//   shutdown (`ExtHostPower$onWillShutdown`), and `NotifySpeedLimit` is the
//   exposed `ExtHostPower$onDidChangeSpeedLimit` sender (no caller yet).
// - Logger level: `ExtHostLogLevelServiceShape.$setLogLevel(logLevel,
//   resource?)` (verified against compiled `extHostLoggerService.js`; the
//   workbench's `mainThreadLogService.js` calls it through
//   `ExtHostContext.ExtHostLogLevelServiceShape`). Routes `$setLogLevel`,
//   `ExtHostLoggerService$setLogLevel` and
//   `ExtHostLogLevelServiceShape$setLogLevel` accept `[logLevel]`,
//   `[logLevel, resource]`, `{ logLevel | level, resource }` or a bare number.
//   The level is the VS Code `LogLevel` enum (0 Off, 1 Trace, 2 Debug,
//   3 Info, 4 Warning, 5 Error) and an optional resource is normalized to URI
//   components for `URI.revive`. Mountain's `logger:setLogLevel` sends
//   `[level]` with no resource (the global level).
// ============================================================================

/** Reads one positional or named argument for a Wave 8 power/logger route. */
function Wave8PowerArgumentOf(
	Payload: any,
	Index: number,
	Key: string,
): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		if (Key in Payload) return Payload[Key];

		if (Array.isArray(Payload.arguments)) return Payload.arguments[Index];

		if (Array.isArray(Payload.args)) return Payload.args[Index];

		return undefined;
	}

	return Index === 0 ? Payload : undefined;
}

/** Normalizes a boolean power flag (`isOnBattery`) from a payload. */
function Wave8PowerBooleanOf(Payload: any, Key: string): boolean {
	const Raw = Wave8PowerArgumentOf(Payload, 0, Key);

	if (typeof Raw === "boolean") return Raw;

	if (typeof Raw === "string") return Raw === "true" || Raw === "1";

	if (typeof Raw === "number") return Raw !== 0;

	return false;
}

/** Normalizes the thermal-state string from a payload. */
function Wave8PowerStateOf(Payload: any): string {
	const Raw = Wave8PowerArgumentOf(Payload, 0, "state");

	return typeof Raw === "string" ? Raw : String(Raw ?? "");
}

/** Normalizes a numeric speed limit from a payload (default `0`). */
function Wave8PowerNumberArgOf(Payload: any, Key: string): number {
	const Raw = Wave8PowerArgumentOf(Payload, 0, Key);

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0 && Number.isFinite(Number(Raw))) {
		return Number(Raw);
	}

	return 0;
}

/** Extracts the numeric VS Code `LogLevel` for `$setLogLevel`. */
function Wave8LogLevelOf(Payload: any): number {
	const Raw =
		Wave8PowerArgumentOf(Payload, 0, "logLevel") ??
		Wave8PowerArgumentOf(Payload, 0, "level");

	const Level =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && Raw.length > 0
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Level)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingLogLevel:$setLogLevel",
		);
	}

	return Level;
}

/** Builds `$setLogLevel(logLevel, resource?)` arguments. */
function Wave8SetLogLevelArgsOf(Payload: any): unknown[] {
	const Level = Wave8LogLevelOf(Payload);

	const ResourceRaw = Wave8PowerArgumentOf(Payload, 1, "resource");

	if (ResourceRaw === undefined || ResourceRaw === null) return [Level];

	const Resource = NormalizeUri(ResourceRaw);

	return Resource ? [Level, Resource] : [Level];
}

/** Wave 8 power-event and logger-level notification routes. */
const Wave8PowerNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidSuspend: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidSuspend",

		() => [],
	),

	"ExtHostPower$onDidSuspend": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidSuspend",

		() => [],
	),

	$onDidResume: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidResume",

		() => [],
	),

	"ExtHostPower$onDidResume": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidResume",

		() => [],
	),

	$onDidChangeOnBatteryPower: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeOnBatteryPower",

		(Payload: any) => [Wave8PowerBooleanOf(Payload, "isOnBattery")],
	),

	"ExtHostPower$onDidChangeOnBatteryPower": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeOnBatteryPower",

		(Payload: any) => [Wave8PowerBooleanOf(Payload, "isOnBattery")],
	),

	$onDidChangeThermalState: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeThermalState",

		(Payload: any) => [Wave8PowerStateOf(Payload)],
	),

	"ExtHostPower$onDidChangeThermalState": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeThermalState",

		(Payload: any) => [Wave8PowerStateOf(Payload)],
	),

	$onDidChangeSpeedLimit: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeSpeedLimit",

		(Payload: any) => [Wave8PowerNumberArgOf(Payload, "limit")],
	),

	"ExtHostPower$onDidChangeSpeedLimit": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeSpeedLimit",

		(Payload: any) => [Wave8PowerNumberArgOf(Payload, "limit")],
	),

	$onWillShutdown: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onWillShutdown",

		() => [],
	),

	"ExtHostPower$onWillShutdown": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onWillShutdown",

		() => [],
	),

	$onDidLockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidLockScreen",

		() => [],
	),

	"ExtHostPower$onDidLockScreen": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidLockScreen",

		() => [],
	),

	$onDidUnlockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidUnlockScreen",

		() => [],
	),

	"ExtHostPower$onDidUnlockScreen": CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidUnlockScreen",

		() => [],
	),

	$setLogLevel: CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => Wave8SetLogLevelArgsOf(Payload),
	),

	"ExtHostLoggerService$setLogLevel": CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => Wave8SetLogLevelArgsOf(Payload),
	),

	"ExtHostLogLevelServiceShape$setLogLevel": CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => Wave8SetLogLevelArgsOf(Payload),
	),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8PowerNotificationRoutes,
);

// ============================================================================
// Wave 8: grouped low-frequency ext-host callbacks (task-94)
//
// ## Contract
//
// - Every route maps a Mountain/Sky reverse method name to the vanilla
//   `ExtHost*` proxy method the compiled `extHost.protocol.js` exposes; the
//   signatures below are taken from `Dependency/Microsoft/Dependency/Editor/
//   src/vs/workbench/api/common/extHost.protocol.ts`.
// - Status bar: `$acceptStaticEntries(added?: StatusBarItemDto[])` and
//   `ExtHostStatusBar$acceptStaticEntries` -> `ExtHostStatusBar`.
//   `$acceptStaticEntries`; accepts a bare array, `[added]` or `{ added }`.
//   Mountain's `StatusBarProvider` sends `ExtHostStatusBar$acceptStaticEntries`
//   with a `StatusBarItemDto` on every `SetStatusBarEntryImpl` (best-effort).
// - Output: `$setVisibleChannel(channelId: string | null)` and
//   `ExtHostOutputService$setVisibleChannel` -> `ExtHostOutputService`.
//   `$setVisibleChannel`; accepts a bare string/null, `[channelId]` or
//   `{ channelId | channel | id }`. Mountain's `OutputProvider` reveal/close
//   sends `ExtHostOutputService$setVisibleChannel` (`reveal` sends the
//   channel id; `close` sends `null`, matching the single-visible-channel
//   ext-host state).
// - Share: `$provideShare(handle, shareableItem, token)` and
//   `ExtHostShare$provideShare` -> `ExtHostShare.$provideShare` with
//   `CancellationTokenStub`; accepts `[handle, item]` or
//   `{ handle, shareableItem | item }`.
// - Webview CSP: `$onMissingCsp(handle, extensionId)` and
//   `ExtHostWebviews$onMissingCsp` -> `ExtHostWebviews.$onMissingCsp`.
// - Window: `$onDidChangeActiveNativeWindowHandle(handle: string |
//   undefined)` and `ExtHostWindow$onDidChangeActiveNativeWindowHandle` ->
//   `ExtHostWindow.$onDidChangeActiveNativeWindowHandle`; accepts a bare
//   string/null, `[handle]` or `{ handle | windowHandle }`.
// - Workspace: `$acceptWorkspaceFolderLocations(data)` and
//   `ExtHostWorkspace$acceptWorkspaceFolderLocations` ->
//   `ExtHostWorkspace.$acceptWorkspaceFolderLocations`; each entry is
//   `{ folder, locations: [{ uri, name }] }`. `$handleTextSearchResult(result,
//   requestId)` and `ExtHostWorkspace$handleTextSearchResult` ->
//   `ExtHostWorkspace.$handleTextSearchResult`; `$provideCanonicalUri(uri,
//   targetScheme, token)` and `ExtHostWorkspace$provideCanonicalUri` ->
//   `ExtHostWorkspace.$provideCanonicalUri` with `CancellationTokenStub`.
// - Task: `$resolveTask(handle, taskDTO)`, `$resolveVariables(workspaceFolder,
//   toResolve)`, `$findExecutable(command, cwd?, paths?)`,
//   `$jsonTasksSupported()`, `$onDidStartTaskProblemMatchers(status)` and
//   `$onDidEndTaskProblemMatchers(status)` (plus `ExtHostTask$*` and
//   `ExtHostTaskService$*` aliases) -> the matching `ExtHostTask` methods.
// - Every route accepts positional arguments or named object fields; the
//   missing optional trailing arguments stay `undefined` (never dropped for
//   `$findExecutable`).
//
// ## Limits
//
// - `$acceptStaticEntries` is sent by Mountain's `StatusBarProvider` as a
//   one-entry best-effort notification on each `SetStatusBarEntryImpl`; it does
//   not replay existing entries at startup and a markdown tooltip or non-string
//   command is omitted from the DTO. Disposing an entry does not remove the
//   ext-host row because this protocol has no static-entry removal method.
// - `$onMissingCsp` has a Mountain sender (see the Wave 9 P2 note below):
//   `WebviewProvider::SetWebviewHTMLImpl` scans the HTML for a
//   `content-security-policy` token and sends `ExtHostWebviews$onMissingCsp`
//   best-effort on each set; the scan is a substring check, not an HTML parser.
// - `$onDidChangeActiveNativeWindowHandle` has a Mountain sender (Wave 9):
//   `Binary/Main/AppLifecycle/Close.rs` sends it on `WindowEvent::Focused`
//   with the base64 Windows `HWND` bytes (or `null` on blur and on
//   non-Windows); there is no startup send, so the ext host learns the handle
//   on the first focus event.
// - `$acceptWorkspaceFolderLocations` has a Mountain sender (Wave 9): the
//   `getWorkspaceFolderLocations` Track effect and workspace-folder updates
//   send one `{ folder, locations }` row per folder with the folder URI as
//   its only location (`FolderLocationService` has no Land counterpart).
// - `$provideCanonicalUri` has a Mountain sender in wave 12:
//   `WorkspaceProvider.ProvideCanonicalUri` sends
//   `ExtHostWorkspace$provideCanonicalUri` for the provider registered under
//   the URI scheme, and `IsResourceTrusted` invokes it for non-`file` schemes
//   (workspace-trust canonicalization).
// - `$handleTextSearchResult` has no Mountain sender: Mountain's text search
//   returns one `TextSearch` result to Sky; the streaming `$startTextSearch`
//   request/response path that feeds `requestId` results to the ext host is
//   not wired.
// - `$provideShare` has no Mountain sender: there is no share service or
//   provider registry in Mountain yet.
// - Task problem matchers have a Mountain sender (Wave 9): a local task whose
//   definition declares a non-empty `problemMatchers` list reports
//   `hasDefinedMatchers: true` and sends `$onDidStartTaskProblemMatchers` /
//   `$onDidEndTaskProblemMatchers` around the process lifetime; `hasErrors` is
//   the exit code, not an output scan.
// - `$resolveTask`, `$resolveVariables`, `$findExecutable` and
//   `$jsonTasksSupported` have no direct Mountain sender; the execute-task
//   route resolves provider tasks through `ExtHostTask.$resolveTask` itself,
//   and Mountain's task resolver does not call the ext-host variable or
//   executable helpers yet.
// ============================================================================

/** Reads a positional or named argument for one Wave 8 P2 callback route. */
function Wave8P2ArgumentOf(
	Payload: any,
	Index: number,
	Key: string,
): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Normalizes the `$acceptStaticEntries` added list. */
function Wave8P2StaticEntriesOf(Payload: any): any[] {
	if (Array.isArray(Payload)) {
		return Array.isArray(Payload[0]) ? Payload[0] : Payload;
	}

	const Raw =
		Wave8P2ArgumentOf(Payload, 0, "added") ??
		Wave8P2ArgumentOf(Payload, 0, "entries") ??
		Payload?.items;

	return Array.isArray(Raw) ? Raw : [];
}

/** Normalizes the `$acceptWorkspaceFolderLocations` data list. */
function Wave8P2FolderLocationsOf(Payload: any): any[] {
	if (Array.isArray(Payload)) {
		return Array.isArray(Payload[0]) ? Payload[0] : Payload;
	}

	const Raw =
		Wave8P2ArgumentOf(Payload, 0, "data") ??
		Wave8P2ArgumentOf(Payload, 0, "locations") ??
		Wave8P2ArgumentOf(Payload, 0, "folders") ??
		Payload?.items;

	if (Array.isArray(Raw)) return Raw;

	return Raw && typeof Raw === "object" ? [Raw] : [];
}

/** Normalizes the `$setVisibleChannel` channel id. */
function Wave8P2VisibleChannelOf(Payload: any): string | null {
	if (Payload === null || Payload === undefined) return null;

	if (typeof Payload === "string") return Payload;

	const Raw =
		Wave8P2ArgumentOf(Payload, 0, "channelId") ??
		Wave8P2ArgumentOf(Payload, 0, "channel") ??
		Wave8P2ArgumentOf(Payload, 0, "id");

	if (Raw === null || Raw === undefined) return null;

	return typeof Raw === "string" ? Raw : String(Raw);
}

/** Normalizes the `$onDidChangeActiveNativeWindowHandle` handle. */
function Wave8P2ActiveWindowHandleOf(Payload: any): string | undefined {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: Payload && typeof Payload === "object"
			? (Payload.handle ??
				Payload.windowHandle ??
				Payload.activeNativeWindowHandle)
			: Payload;

	if (Raw === null || Raw === undefined) return undefined;

	return typeof Raw === "string" ? Raw : String(Raw);
}

/** Normalizes the `$handleTextSearchResult` result and request id. */
function Wave8P2TextSearchResultOf(Payload: any): any[] {
	const Result =
		Wave8P2ArgumentOf(Payload, 0, "result") ??
		Wave8P2ArgumentOf(Payload, 0, "match") ??
		(Payload && typeof Payload === "object" && !Array.isArray(Payload)
			? Payload
			: undefined);

	const RequestId =
		Wave8P2ArgumentOf(Payload, 1, "requestId") ??
		Wave8P2ArgumentOf(Payload, 1, "id");

	return [Result, RequestId];
}

/** Normalizes a provider handle that may arrive as a DTO or a number. */
function Wave8P2HandleOf(Raw: any): number {
	const Value =
		Raw && typeof Raw === "object"
			? (Raw.value ?? Raw.Value ?? Raw.handle ?? Raw.Handle)
			: Raw;

	const NumberValue = Number(Value);

	return Number.isFinite(NumberValue) ? NumberValue : 0;
}

/** Normalizes the `$resolveTask` handle and task DTO. */
function Wave8P2ResolveTaskArgsOf(Payload: any): any[] {
	const Handle = Wave8P2HandleOf(
		Wave8P2ArgumentOf(Payload, 0, "handle") ??
			Wave8P2ArgumentOf(Payload, 0, "providerHandle"),
	);

	const Task =
		Wave8P2ArgumentOf(Payload, 1, "task") ??
		Wave8P2ArgumentOf(Payload, 1, "taskDTO") ??
		(Array.isArray(Payload) ? Payload[1] : Payload?.task);

	return [Handle, Task];
}

/** Normalizes the `$resolveVariables` workspace folder and resolve set. */
function Wave8P2ResolveVariablesArgsOf(Payload: any): any[] {
	const WorkspaceFolder =
		Wave8P2ArgumentOf(Payload, 0, "workspaceFolder") ??
		Wave8P2ArgumentOf(Payload, 0, "folder");

	const ToResolve =
		Wave8P2ArgumentOf(Payload, 1, "toResolve") ??
		Wave8P2ArgumentOf(Payload, 1, "resolve") ??
		(Payload && typeof Payload === "object" && !Array.isArray(Payload)
			? (Payload.toResolve ?? Payload.resolve)
			: undefined);

	return [WorkspaceFolder, ToResolve];
}

/** Wave 8 low-frequency ext-host notification routes. */
const Wave8P2NotificationRoutes: Record<string, ReverseRoute> = {
	$acceptStaticEntries: CallRoute(
		"Notification",

		"ExtHostStatusBar",

		"$acceptStaticEntries",

		(Payload: any) => [Wave8P2StaticEntriesOf(Payload)],
	),

	"ExtHostStatusBar$acceptStaticEntries": CallRoute(
		"Notification",

		"ExtHostStatusBar",

		"$acceptStaticEntries",

		(Payload: any) => [Wave8P2StaticEntriesOf(Payload)],
	),

	$setVisibleChannel: CallRoute(
		"Notification",

		"ExtHostOutputService",

		"$setVisibleChannel",

		(Payload: any) => [Wave8P2VisibleChannelOf(Payload)],
	),

	"ExtHostOutputService$setVisibleChannel": CallRoute(
		"Notification",

		"ExtHostOutputService",

		"$setVisibleChannel",

		(Payload: any) => [Wave8P2VisibleChannelOf(Payload)],
	),

	$onMissingCsp: CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMissingCsp",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "handle") ??
				Wave8P2ArgumentOf(Payload, 0, "webviewHandle"),

			Wave8P2ArgumentOf(Payload, 1, "extensionId") ??
				Wave8P2ArgumentOf(Payload, 1, "extension"),
		],
	),

	"ExtHostWebviews$onMissingCsp": CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMissingCsp",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "handle") ??
				Wave8P2ArgumentOf(Payload, 0, "webviewHandle"),

			Wave8P2ArgumentOf(Payload, 1, "extensionId") ??
				Wave8P2ArgumentOf(Payload, 1, "extension"),
		],
	),

	$onDidChangeActiveNativeWindowHandle: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeActiveNativeWindowHandle",

		(Payload: any) => [Wave8P2ActiveWindowHandleOf(Payload)],
	),

	"ExtHostWindow$onDidChangeActiveNativeWindowHandle": CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeActiveNativeWindowHandle",

		(Payload: any) => [Wave8P2ActiveWindowHandleOf(Payload)],
	),

	$acceptWorkspaceFolderLocations: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$acceptWorkspaceFolderLocations",

		(Payload: any) => [Wave8P2FolderLocationsOf(Payload)],
	),

	"ExtHostWorkspace$acceptWorkspaceFolderLocations": CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$acceptWorkspaceFolderLocations",

		(Payload: any) => [Wave8P2FolderLocationsOf(Payload)],
	),

	$handleTextSearchResult: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$handleTextSearchResult",

		(Payload: any) => Wave8P2TextSearchResultOf(Payload),
	),

	"ExtHostWorkspace$handleTextSearchResult": CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$handleTextSearchResult",

		(Payload: any) => Wave8P2TextSearchResultOf(Payload),
	),

	$onDidStartTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	"ExtHostTask$onDidStartTaskProblemMatchers": CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	"ExtHostTaskService$onDidStartTaskProblemMatchers": CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	$onDidEndTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	"ExtHostTask$onDidEndTaskProblemMatchers": CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	"ExtHostTaskService$onDidEndTaskProblemMatchers": CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),
};

/** Wave 8 low-frequency ext-host request routes. */
const Wave8P2RequestRoutes: Record<string, ReverseRoute> = {
	$provideShare: CallRoute(
		"Request",

		"ExtHostShare",

		"$provideShare",

		(Payload: any) => [
			Wave8P2HandleOf(Wave8P2ArgumentOf(Payload, 0, "handle")),

			Wave8P2ArgumentOf(Payload, 1, "shareableItem") ??
				Wave8P2ArgumentOf(Payload, 1, "item"),

			CancellationTokenStub,
		],
	),

	"ExtHostShare$provideShare": CallRoute(
		"Request",

		"ExtHostShare",

		"$provideShare",

		(Payload: any) => [
			Wave8P2HandleOf(Wave8P2ArgumentOf(Payload, 0, "handle")),

			Wave8P2ArgumentOf(Payload, 1, "shareableItem") ??
				Wave8P2ArgumentOf(Payload, 1, "item"),

			CancellationTokenStub,
		],
	),

	$provideCanonicalUri: CallRoute(
		"Request",

		"ExtHostWorkspace",

		"$provideCanonicalUri",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "uri") ?? Payload,

			Wave8P2ArgumentOf(Payload, 1, "targetScheme") ??
				Wave8P2ArgumentOf(Payload, 1, "scheme"),

			CancellationTokenStub,
		],
	),

	"ExtHostWorkspace$provideCanonicalUri": CallRoute(
		"Request",

		"ExtHostWorkspace",

		"$provideCanonicalUri",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "uri") ?? Payload,

			Wave8P2ArgumentOf(Payload, 1, "targetScheme") ??
				Wave8P2ArgumentOf(Payload, 1, "scheme"),

			CancellationTokenStub,
		],
	),

	$resolveTask: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => Wave8P2ResolveTaskArgsOf(Payload),
	),

	"ExtHostTask$resolveTask": CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => Wave8P2ResolveTaskArgsOf(Payload),
	),

	"ExtHostTaskService$resolveTask": CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => Wave8P2ResolveTaskArgsOf(Payload),
	),

	$resolveVariables: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => Wave8P2ResolveVariablesArgsOf(Payload),
	),

	"ExtHostTask$resolveVariables": CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => Wave8P2ResolveVariablesArgsOf(Payload),
	),

	"ExtHostTaskService$resolveVariables": CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => Wave8P2ResolveVariablesArgsOf(Payload),
	),

	$findExecutable: CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "command"),

			Wave8P2ArgumentOf(Payload, 1, "cwd"),

			Wave8P2ArgumentOf(Payload, 2, "paths"),
		],
	),

	"ExtHostTask$findExecutable": CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "command"),

			Wave8P2ArgumentOf(Payload, 1, "cwd"),

			Wave8P2ArgumentOf(Payload, 2, "paths"),
		],
	),

	"ExtHostTaskService$findExecutable": CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			Wave8P2ArgumentOf(Payload, 0, "command"),

			Wave8P2ArgumentOf(Payload, 1, "cwd"),

			Wave8P2ArgumentOf(Payload, 2, "paths"),
		],
	),

	$jsonTasksSupported: CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
	),

	"ExtHostTask$jsonTasksSupported": CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
	),

	"ExtHostTaskService$jsonTasksSupported": CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
	),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8P2NotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8P2RequestRoutes,
);

// ============================================================================
// Wave 8 SCM input-box value, selected-repository and resource-command
// callbacks (wave8-scm, task-90).
//
// Compiled reference:
// - `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostSCM.js`
//   declares `$onInputBoxValueChange(sourceControlHandle, value)`,
//   `$setSelectedSourceControl(selectedSourceControlHandle)` and
//   `$executeResourceCommand(sourceControlHandle, groupHandle, handle,
//   preserveFocus)` on `ExtHostSCM`.
// - `.../browser/mainThreadSCM.js` calls the first two from the workbench
//   input-box `onDidChange` and `ISCMViewService.onDidFocusRepository`, and
//   `MainThreadSCMResource.open` calls `$executeResourceCommand` with the
//   source-control, group and resource handles.
//
// Wire shapes accepted here: positional arrays (`[handle, value]`,
// `[sourceControlHandle, groupHandle, resourceHandle, preserveFocus]`, the
// Mountain wire shape) and named object fields (`handle`/`sourceControlHandle`,
// `value`, `groupHandle`, `resourceHandle`, `preserveFocus`). Every route also
// accepts the vanilla `ExtHostSCM$<method>` alias.
//
// State machine: InputBoxIdle -> ValueChanged -> Notified;
// SelectedProvider -> Selected -> Notified. `$executeResourceCommand` is a
// Request so the workbench receives the ext-host command result.
// ============================================================================

/** Reads a positional or named argument for one Wave 8 SCM callback route. */
function Wave8SCMArgumentOf(
	Payload: any,
	Index: number,
	Keys: string[],
): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) return Payload[Key];
		}
	}

	return undefined;
}

/** Normalizes a required SCM callback handle (number or numeric string). */
function Wave8SCMHandleOf(Raw: any, Method: string): number {
	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
}

/** Normalizes the optional `$setSelectedSourceControl` handle. */
function Wave8SCMSelectedHandleOf(Raw: any): number | undefined {
	if (Raw === undefined || Raw === null || Raw === "") return undefined;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		"Cocoon:Reverse:InvalidSelectedHandle:$setSelectedSourceControl",
	);
}

/** Builds the `$onInputBoxValueChange` route. */
function Wave8SCMInputBoxValueRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onInputBoxValueChange",

		Run: (Payload: any, State: ReverseState) => {
			const Method = "$onInputBoxValueChange";

			const Handle = Wave8SCMHandleOf(
				Wave8SCMArgumentOf(Payload, 0, [
					"handle",
					"sourceControlHandle",
					"scmHandle",
				]),

				Method,
			);

			const RawValue = Wave8SCMArgumentOf(Payload, 1, ["value"]);

			const Value =
				typeof RawValue === "string"
					? RawValue
					: String(RawValue ?? "");

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$onInputBoxValueChange(Handle, Value);
		},

		Shape: "ExtHostSCM",
	};
}

/** Builds the `$setSelectedSourceControl` route. */
function Wave8SCMSelectedSourceControlRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$setSelectedSourceControl",

		Run: (Payload: any, State: ReverseState) => {
			const Handle = Wave8SCMSelectedHandleOf(
				Wave8SCMArgumentOf(Payload, 0, [
					"handle",
					"selectedSourceControlHandle",
					"sourceControlHandle",
				]),
			);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$setSelectedSourceControl(Handle);
		},

		Shape: "ExtHostSCM",
	};
}

/** Builds the `$executeResourceCommand` request route. */
function Wave8SCMExecuteResourceCommandRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$executeResourceCommand",

		Run: (Payload: any, State: ReverseState) => {
			const Method = "$executeResourceCommand";

			const SourceControlHandle = Wave8SCMHandleOf(
				Wave8SCMArgumentOf(Payload, 0, [
					"handle",
					"sourceControlHandle",
					"scmHandle",
				]),

				Method,
			);

			const GroupHandle = Wave8SCMHandleOf(
				Wave8SCMArgumentOf(Payload, 1, [
					"groupHandle",
					"handleGroup",
				]),

				Method,
			);

			const ResourceHandle = Wave8SCMHandleOf(
				Wave8SCMArgumentOf(Payload, 2, [
					"resourceHandle",
					"resource",
				]),

				Method,
			);

			const RawFocus = Wave8SCMArgumentOf(Payload, 3, [
				"preserveFocus",
			]);

			const PreserveFocus =
				RawFocus === true || RawFocus === "true" || RawFocus === 1;

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$executeResourceCommand(
				SourceControlHandle,

				GroupHandle,

				ResourceHandle,

				PreserveFocus,
			);
		},

		Shape: "ExtHostSCM",
	};
}

/** Wave 8 SCM workbench -> ext-host notification routes. */
const Wave8SCMNotificationRoutes: Record<string, ReverseRoute> = {
	$onInputBoxValueChange: Wave8SCMInputBoxValueRoute(),

	"ExtHostSCM$onInputBoxValueChange": Wave8SCMInputBoxValueRoute(),

	$setSelectedSourceControl: Wave8SCMSelectedSourceControlRoute(),

	"ExtHostSCM$setSelectedSourceControl":
		Wave8SCMSelectedSourceControlRoute(),
};

/** Wave 8 SCM resource-command request routes. */
const Wave8SCMRequestRoutes: Record<string, ReverseRoute> = {
	$executeResourceCommand: Wave8SCMExecuteResourceCommandRoute(),

	"ExtHostSCM$executeResourceCommand":
		Wave8SCMExecuteResourceCommandRoute(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8SCMNotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8SCMRequestRoutes,
);

// =========================================================================
// Wave 8: comments reverse callbacks, auth session/dynamic-provider
// callbacks and notebook search/execution callbacks
// (wave8-comments-lf-auth, task-93).
//
// Contract:
// - Comments (compiled `extHostComments.js`): `$provideCommentingRanges`,
//   `$createCommentThreadTemplate`, `$updateCommentThreadTemplate`,
//   `$deleteCommentThread`, `$setActiveComment` and `$toggleReaction` call
//   `ExtHostComments.$<method>`. Handles are numeric (numeric strings are
//   coerced); URIs are normalized with `NormalizeUri`; ranges, comment info,
//   comments and reactions are forwarded as received. The canonical keys are
//   `ExtHostComments$<method>` (Mountain sender spelling), with bare
//   `$<method>` (workbench `mainThreadComments.js` caller spelling) and
//   `comments.<method>` (Sky) aliases.
//   `$deleteCommentThread` is the only notification; the other five are
//   requests (matching the compiled ext-host methods' async shapes).
//   `$revealCommentThread`/`$hideCommentThread` are `MainThreadComments`
//   methods called by the extension host (Mountain's `MainThreadServices`
//   handles them), not `ExtHostComments` callbacks; `$acceptCommentThreads`
//   has no compiled ext-host method. Both stay unmapped.
// - Authentication: `$getSessions`, `$createSession`, `$removeSession`,
//   `$getSessionsFromChallenges`, `$createSessionFromChallenges`,
//   `$registerDynamicAuthProvider` and `$registerXaaAuthProvider` call the
//   matching `ExtHostAuthentication` methods with the workbench
//   `mainThreadAuthentication.js` argument order. Every route accepts a
//   positional array or a named object and has an
//   `ExtHostAuthentication$<method>` alias plus a bare `$<method>` alias.
// - Notebook: `ExtHostNotebook$searchInNotebooks`,
//   `ExtHostNotebookKernels$executeCells` and
//   `ExtHostNotebookKernels$cancelCells` call the compiled ext-host methods
//   (`notebook.searchInNotebooks` is a Sky alias). No
//   `$provideNotebookDocumentBackups` method exists in the compiled ext host,
//   so no route is added for it.
// State machine: CommentControllerRegistered -> CallbackRequested -> Reply;
// AuthProviderRegistered -> SessionRequested -> SessionStored/Removed;
// NotebookOpened -> SearchRequested -> ResultsReturned;
// CellExecutionRequested -> Execute/Cancel.
// =========================================================================

/** Reads a positional or named argument for one Wave 8 comments/LF/auth route. */
function Wave8CommentsLfAuthArgumentOf(
	Payload: any,
	Index: number,
	Key: string,
): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Reads the first defined named argument from a list of aliases. */
function Wave8CommentsLfAuthFirstOf(
	Payload: any,
	Index: number,
	Keys: string[],
): any {
	for (const Key of Keys) {
		const Value = Wave8CommentsLfAuthArgumentOf(Payload, Index, Key);

		if (Value !== undefined) return Value;
	}

	return undefined;
}

/** Coerces a numeric ext-host comment handle (number or numeric string). */
function Wave8CommentsLfAuthHandleOf(Value: any, Method: string): number {
	const Raw =
		typeof Value === "string" && /^\d+$/.test(Value)
			? Number(Value)
			: Value;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
}

/** Requires a URI-shaped value and normalizes it to URI components. */
function Wave8CommentsLfAuthUriOf(Value: any, Method: string): any {
	const Uri = NormalizeUri(Value);

	if (Uri === undefined || Uri === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
}

/** Reads a non-empty provider id from a positional or named argument. */
function Wave8CommentsLfAuthProviderOf(
	Payload: any,
	Method: string,
): string {
	const Raw = Wave8CommentsLfAuthFirstOf(Payload, 0, [
		"providerId",
		"provider",
		"id",
	]);

	if (typeof Raw !== "string" || Raw.length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingProviderId:${Method}`,
		);
	}

	return Raw;
}

/** Normalizes a scopes argument to a string array. */
function Wave8CommentsLfAuthScopesOf(Value: any): string[] {
	return Array.isArray(Value)
		? Value.filter((Each: any): Each is string => typeof Each === "string")
		: [];
}

/** Normalizes an options argument to a plain object. */
function Wave8CommentsLfAuthOptionsOf(Value: any): Record<string, any> {
	return Value &&
		typeof Value === "object" &&
		!Array.isArray(Value)
		? { ...Value }
		: {};
}

/** Wave 8 comments callback routes. */
function Wave8CommentsLfAuthProvideCommentingRangesRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$provideCommentingRanges",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideCommentingRanges";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const Uri = Wave8CommentsLfAuthUriOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, ["uri", "resource"]),
				Method,
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			return Comments.$provideCommentingRanges(
				Handle,
				Uri,
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 8 create-comment-thread-template route. */
function Wave8CommentsLfAuthCreateTemplateRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$createCommentThreadTemplate",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createCommentThreadTemplate";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const Uri = Wave8CommentsLfAuthUriOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, ["uri", "resource"]),
				Method,
			);

			const Range = Wave8CommentsLfAuthArgumentOf(
				Payload,
				2,
				"range",
			);

			const EditorId = Wave8CommentsLfAuthArgumentOf(
				Payload,
				3,
				"editorId",
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$createCommentThreadTemplate(
				Handle,
				Uri,
				Range ?? null,
				EditorId,
			);

			return undefined;
		},
	};
}

/** Wave 8 update-comment-thread-template route. */
function Wave8CommentsLfAuthUpdateTemplateRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$updateCommentThreadTemplate",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$updateCommentThreadTemplate";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const ThreadHandle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, [
					"threadHandle",
					"commentThreadHandle",
				]),
				Method,
			);

			const Range = Wave8CommentsLfAuthArgumentOf(
				Payload,
				2,
				"range",
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$updateCommentThreadTemplate(
				Handle,
				ThreadHandle,
				Range ?? null,
			);

			return undefined;
		},
	};
}

/** Wave 8 delete-comment-thread route. */
function Wave8CommentsLfAuthDeleteThreadRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$deleteCommentThread",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$deleteCommentThread";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const ThreadHandle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, [
					"threadHandle",
					"commentThreadHandle",
				]),
				Method,
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			Comments.$deleteCommentThread(Handle, ThreadHandle);

			return undefined;
		},
	};
}

/** Wave 8 set-active-comment route. */
function Wave8CommentsLfAuthSetActiveCommentRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$setActiveComment",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$setActiveComment";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const CommentInfo = Wave8CommentsLfAuthFirstOf(Payload, 1, [
				"commentInfo",
				"comment",
			]);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$setActiveComment(
				Handle,
				CommentInfo === null ? undefined : CommentInfo,
			);

			return undefined;
		},
	};
}

/** Wave 8 toggle-reaction route. */
function Wave8CommentsLfAuthToggleReactionRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$toggleReaction",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$toggleReaction";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"commentControllerHandle",
					"controllerHandle",
				]),
				Method,
			);

			const ThreadHandle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, [
					"threadHandle",
					"commentThreadHandle",
				]),
				Method,
			);

			const Uri = Wave8CommentsLfAuthUriOf(
				Wave8CommentsLfAuthFirstOf(Payload, 2, ["uri", "resource"]),
				Method,
			);

			const Comment = Wave8CommentsLfAuthArgumentOf(
				Payload,
				3,
				"comment",
			);

			const Reaction = Wave8CommentsLfAuthArgumentOf(
				Payload,
				4,
				"reaction",
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			return Comments.$toggleReaction(
				Handle,
				ThreadHandle,
				Uri,
				Comment,
				Reaction,
			);
		},
	};
}

/** Wave 8 comments reverse request routes. */
const Wave8CommentsLfAuthCommentRequestRoutes: Record<
	string,
	ReverseRoute
> = {
	"ExtHostComments$provideCommentingRanges":
		Wave8CommentsLfAuthProvideCommentingRangesRoute(),

	"ExtHostComments$createCommentThreadTemplate":
		Wave8CommentsLfAuthCreateTemplateRoute(),

	"ExtHostComments$updateCommentThreadTemplate":
		Wave8CommentsLfAuthUpdateTemplateRoute(),

	"ExtHostComments$setActiveComment":
		Wave8CommentsLfAuthSetActiveCommentRoute(),

	"ExtHostComments$toggleReaction":
		Wave8CommentsLfAuthToggleReactionRoute(),
};

/** Wave 8 comments reverse notification routes. */
const Wave8CommentsLfAuthCommentNotificationRoutes: Record<
	string,
	ReverseRoute
> = {
	"ExtHostComments$deleteCommentThread":
		Wave8CommentsLfAuthDeleteThreadRoute(),
};

// Workbench `mainThreadComments.js` caller spellings and Sky aliases.
Wave8CommentsLfAuthCommentRequestRoutes["$provideCommentingRanges"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$provideCommentingRanges"
	];

Wave8CommentsLfAuthCommentRequestRoutes["$createCommentThreadTemplate"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$createCommentThreadTemplate"
	];

Wave8CommentsLfAuthCommentRequestRoutes["$updateCommentThreadTemplate"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$updateCommentThreadTemplate"
	];

Wave8CommentsLfAuthCommentRequestRoutes["$toggleReaction"] =
	Wave8CommentsLfAuthCommentRequestRoutes["ExtHostComments$toggleReaction"];

Wave8CommentsLfAuthCommentRequestRoutes["$setActiveComment"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$setActiveComment"
	];

Wave8CommentsLfAuthCommentRequestRoutes["comments.provideCommentingRanges"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$provideCommentingRanges"
	];

Wave8CommentsLfAuthCommentRequestRoutes[
	"comments.createCommentThreadTemplate"
] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$createCommentThreadTemplate"
	];

Wave8CommentsLfAuthCommentRequestRoutes[
	"comments.updateCommentThreadTemplate"
] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$updateCommentThreadTemplate"
	];

Wave8CommentsLfAuthCommentRequestRoutes["comments.toggleReaction"] =
	Wave8CommentsLfAuthCommentRequestRoutes["ExtHostComments$toggleReaction"];

Wave8CommentsLfAuthCommentRequestRoutes["comments.setActiveComment"] =
	Wave8CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$setActiveComment"
	];

Wave8CommentsLfAuthCommentNotificationRoutes["$deleteCommentThread"] =
	Wave8CommentsLfAuthCommentNotificationRoutes[
		"ExtHostComments$deleteCommentThread"
	];

Wave8CommentsLfAuthCommentNotificationRoutes["comments.deleteCommentThread"] =
	Wave8CommentsLfAuthCommentNotificationRoutes[
		"ExtHostComments$deleteCommentThread"
	];

/** Wave 8 auth `$getSessions` route. */
function Wave8CommentsLfAuthGetSessionsRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$getSessions",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$getSessions";

			const ProviderId = Wave8CommentsLfAuthProviderOf(Payload, Method);

			const Scopes = Wave8CommentsLfAuthScopesOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 1, "scopes"),
			);

			const Options = Wave8CommentsLfAuthOptionsOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$getSessions(ProviderId, Scopes, Options);
		},
	};
}

/** Wave 8 auth `$createSession` route. */
function Wave8CommentsLfAuthCreateSessionRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$createSession",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createSession";

			const ProviderId = Wave8CommentsLfAuthProviderOf(Payload, Method);

			const Scopes = Wave8CommentsLfAuthScopesOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 1, "scopes"),
			);

			const Options = Wave8CommentsLfAuthOptionsOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$createSession(ProviderId, Scopes, Options);
		},
	};
}

/** Wave 8 auth `$removeSession` route. */
function Wave8CommentsLfAuthRemoveSessionRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$removeSession",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$removeSession";

			const ProviderId = Wave8CommentsLfAuthProviderOf(Payload, Method);

			const SessionId = Wave8CommentsLfAuthFirstOf(Payload, 1, [
				"sessionId",
				"id",
			]);

			if (typeof SessionId !== "string" || SessionId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingSessionId:${Method}`,
				);
			}

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			await Authentication.$removeSession(ProviderId, SessionId);

			return undefined;
		},
	};
}

/** Wave 8 auth `$getSessionsFromChallenges` route. */
function Wave8CommentsLfAuthGetSessionsFromChallengesRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$getSessionsFromChallenges",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$getSessionsFromChallenges";

			const ProviderId = Wave8CommentsLfAuthProviderOf(Payload, Method);

			const Constraint = Wave8CommentsLfAuthArgumentOf(
				Payload,
				1,
				"constraint",
			);

			const Options = Wave8CommentsLfAuthOptionsOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$getSessionsFromChallenges(
				ProviderId,
				Constraint,
				Options,
			);
		},
	};
}

/** Wave 8 auth `$createSessionFromChallenges` route. */
function Wave8CommentsLfAuthCreateSessionFromChallengesRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$createSessionFromChallenges",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createSessionFromChallenges";

			const ProviderId = Wave8CommentsLfAuthProviderOf(Payload, Method);

			const Constraint = Wave8CommentsLfAuthArgumentOf(
				Payload,
				1,
				"constraint",
			);

			const Options = Wave8CommentsLfAuthOptionsOf(
				Wave8CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$createSessionFromChallenges(
				ProviderId,
				Constraint,
				Options,
			);
		},
	};
}

/** Wave 8 auth `$registerDynamicAuthProvider` route. */
function Wave8CommentsLfAuthRegisterDynamicRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$registerDynamicAuthProvider",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const AuthorizationServer = NormalizeUri(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"authorizationServer",
					"authorizationServerComponents",
				]),
			);

			if (
				AuthorizationServer === undefined ||
				AuthorizationServer === null
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:$registerDynamicAuthProvider",
				);
			}

			const ServerMetadata = Wave8CommentsLfAuthArgumentOf(
				Payload,
				1,
				"serverMetadata",
			);

			const ResourceMetadata = Wave8CommentsLfAuthFirstOf(Payload, 2, [
				"resourceMetadata",
				"resource",
			]);

			const ClientId = Wave8CommentsLfAuthArgumentOf(
				Payload,
				3,
				"clientId",
			);

			const ClientSecret = Wave8CommentsLfAuthArgumentOf(
				Payload,
				4,
				"clientSecret",
			);

			const InitialTokens = Wave8CommentsLfAuthArgumentOf(
				Payload,
				5,
				"initialTokens",
			);

			const ProviderId = Wave8CommentsLfAuthFirstOf(Payload, 6, [
				"providerId",
				"id",
			]);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$registerDynamicAuthProvider(
				AuthorizationServer,
				ServerMetadata ?? {},
				ResourceMetadata,
				ClientId,
				ClientSecret,
				InitialTokens,
				ProviderId,
			);
		},
	};
}

/** Wave 8 auth `$registerXaaAuthProvider` route. */
function Wave8CommentsLfAuthRegisterXaaRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$registerXaaAuthProvider",

		Shape: "ExtHostAuthentication",

		Run: async (Payload: any, State: ReverseState) => {
			const Issuer = NormalizeUri(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"issuer",
					"issuerComponents",
				]),
			);

			if (Issuer === undefined || Issuer === null) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:$registerXaaAuthProvider",
				);
			}

			const ServerMetadata = Wave8CommentsLfAuthArgumentOf(
				Payload,
				1,
				"serverMetadata",
			);

			const ClientId = Wave8CommentsLfAuthArgumentOf(
				Payload,
				2,
				"clientId",
			);

			const ClientSecret = Wave8CommentsLfAuthArgumentOf(
				Payload,
				3,
				"clientSecret",
			);

			const InitialTokens = Wave8CommentsLfAuthArgumentOf(
				Payload,
				4,
				"initialTokens",
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$registerXaaAuthProvider(
				Issuer,
				ServerMetadata ?? {},
				ClientId,
				ClientSecret,
				InitialTokens,
			);
		},
	};
}

/** Wave 8 auth reverse request routes. */
const Wave8CommentsLfAuthAuthRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostAuthentication$getSessions":
		Wave8CommentsLfAuthGetSessionsRoute(),

	"ExtHostAuthentication$createSession":
		Wave8CommentsLfAuthCreateSessionRoute(),

	"ExtHostAuthentication$removeSession":
		Wave8CommentsLfAuthRemoveSessionRoute(),

	"ExtHostAuthentication$getSessionsFromChallenges":
		Wave8CommentsLfAuthGetSessionsFromChallengesRoute(),

	"ExtHostAuthentication$createSessionFromChallenges":
		Wave8CommentsLfAuthCreateSessionFromChallengesRoute(),

	"ExtHostAuthentication$registerDynamicAuthProvider":
		Wave8CommentsLfAuthRegisterDynamicRoute(),

	"ExtHostAuthentication$registerXaaAuthProvider":
		Wave8CommentsLfAuthRegisterXaaRoute(),
};

// Workbench `mainThreadAuthentication.js` caller spellings.
Wave8CommentsLfAuthAuthRequestRoutes["$getSessions"] =
	Wave8CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$getSessions"];

Wave8CommentsLfAuthAuthRequestRoutes["$createSession"] =
	Wave8CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$createSession"];

Wave8CommentsLfAuthAuthRequestRoutes["$removeSession"] =
	Wave8CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$removeSession"];

Wave8CommentsLfAuthAuthRequestRoutes["$getSessionsFromChallenges"] =
	Wave8CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$getSessionsFromChallenges"
	];

Wave8CommentsLfAuthAuthRequestRoutes["$createSessionFromChallenges"] =
	Wave8CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$createSessionFromChallenges"
	];

Wave8CommentsLfAuthAuthRequestRoutes["$registerDynamicAuthProvider"] =
	Wave8CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$registerDynamicAuthProvider"
	];

Wave8CommentsLfAuthAuthRequestRoutes["$registerXaaAuthProvider"] =
	Wave8CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$registerXaaAuthProvider"
	];

/** Wave 8 notebook `$searchInNotebooks` route. */
function Wave8CommentsLfAuthSearchInNotebooksRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$searchInNotebooks",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostNotebook$searchInNotebooks";

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"providerHandle",
				]),
				Method,
			);

			const TextQuery = Wave8CommentsLfAuthArgumentOf(
				Payload,
				1,
				"textQuery",
			);

			const ViewTypeFileTargets = Wave8CommentsLfAuthArgumentOf(
				Payload,
				2,
				"viewTypeFileTargets",
			);

			const OtherViewTypeFileTargets = Wave8CommentsLfAuthArgumentOf(
				Payload,
				3,
				"otherViewTypeFileTargets",
			);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			return Notebook.$searchInNotebooks(
				Handle,
				TextQuery,
				Array.isArray(ViewTypeFileTargets)
					? ViewTypeFileTargets
					: [],
				Array.isArray(OtherViewTypeFileTargets)
					? OtherViewTypeFileTargets
					: [],
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 8 notebook kernel cell-execution route (`$executeCells`/`$cancelCells`). */
function Wave8CommentsLfAuthKernelCellsRoute(
	Method: "$executeCells" | "$cancelCells",
): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: Method,

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const RouteMethod = `ExtHostNotebookKernels${Method}`;

			const Handle = Wave8CommentsLfAuthHandleOf(
				Wave8CommentsLfAuthFirstOf(Payload, 0, [
					"handle",
					"kernelHandle",
				]),
				RouteMethod,
			);

			const Uri = Wave8CommentsLfAuthUriOf(
				Wave8CommentsLfAuthFirstOf(Payload, 1, ["uri", "notebookUri"]),
				RouteMethod,
			);

			const Handles = Wave8CommentsLfAuthArgumentOf(
				Payload,
				2,
				"handles",
			);

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			await Kernels[Method](
				Handle,
				Uri,
				Array.isArray(Handles) ? Handles : [],
			);

			return undefined;
		},
	};
}

/** Wave 8 notebook search/execution reverse request routes. */
const Wave8CommentsLfAuthNotebookRequestRoutes: Record<
	string,
	ReverseRoute
> = {
	"ExtHostNotebook$searchInNotebooks":
		Wave8CommentsLfAuthSearchInNotebooksRoute(),

	"ExtHostNotebookKernels$executeCells":
		Wave8CommentsLfAuthKernelCellsRoute("$executeCells"),

	"ExtHostNotebookKernels$cancelCells":
		Wave8CommentsLfAuthKernelCellsRoute("$cancelCells"),
};

// Workbench caller spellings and Sky aliases.
Wave8CommentsLfAuthNotebookRequestRoutes["$searchInNotebooks"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebook$searchInNotebooks"
	];

Wave8CommentsLfAuthNotebookRequestRoutes["notebook.searchInNotebooks"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebook$searchInNotebooks"
	];

Wave8CommentsLfAuthNotebookRequestRoutes["$executeCells"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebookKernels$executeCells"
	];

Wave8CommentsLfAuthNotebookRequestRoutes["$cancelCells"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebookKernels$cancelCells"
	];

Wave8CommentsLfAuthNotebookRequestRoutes["notebook.executeCells"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebookKernels$executeCells"
	];

Wave8CommentsLfAuthNotebookRequestRoutes["notebook.cancelCells"] =
	Wave8CommentsLfAuthNotebookRequestRoutes[
		"ExtHostNotebookKernels$cancelCells"
	];

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8CommentsLfAuthCommentRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8CommentsLfAuthCommentNotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8CommentsLfAuthAuthRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave8CommentsLfAuthNotebookRequestRoutes,
);

// =========================================================================
// END Wave 8 comments reverse callbacks, auth session/dynamic-provider
// callbacks and notebook search/execution callbacks
// (wave8-comments-lf-auth, task-93)
// =========================================================================

// ============================================================================
// Wave 8: debug session rename callback (task-92)
//
// ## Contract
//
// - `ExtHostDebugService$acceptDebugSessionNameChanged` (notification, the
//   spelling Mountain's `Track::Effect::CreateEffectForRequest::Debug`
//   `setDebugSessionName` sends) and the vanilla bare alias
//   `$acceptDebugSessionNameChanged` -> `ExtHostDebugService.
//   $acceptDebugSessionNameChanged(sessionDto, name)`, verified against the
//   compiled `vs/workbench/api/common/extHostDebugService.js` (the ext host
//   resolves the session through `getSession(sessionDto)` and calls
//   `session._acceptNameChanged(name)`; compiled
//   `mainThreadDebugService.js` invokes it from `session.onDidChangeName`).
//   Payloads accept `[sessionDto, name]`, `{ sessionDto | session, name }` or
//   a single DTO carrying `name`; the session DTO is normalized by
//   `DebugSessionDtoOf` (the ext host needs `id` and `type` for an unknown
//   session) and a missing string `name` answers
//   `Cocoon:Reverse:MissingDebugSessionName:<method>`.
// ============================================================================

/** Extracts `(sessionDto, name)` for `$acceptDebugSessionNameChanged`. */
function Wave8DebugRenameOf(
	Payload: any,
	Method: string,
): { Session: any; Name: string } {
	let SessionRaw: any;

	let NameRaw: any;

	if (Array.isArray(Payload)) {
		SessionRaw = Payload[0];

		NameRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		SessionRaw = Payload.sessionDto ?? Payload.session ?? Payload;

		NameRaw = Payload.name;
	} else {
		SessionRaw = Payload;

		NameRaw = undefined;
	}

	if (typeof NameRaw !== "string") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDebugSessionName:${Method}`,
		);
	}

	return {
		Name: NameRaw,

		Session: DebugSessionDtoOf(SessionRaw, Method),
	};
}

/** Wave 8 debug session rename notification routes. */
const Wave8DebugRenameNotificationRoutes: Record<string, ReverseRoute> = {
	$acceptDebugSessionNameChanged: CallRoute(
		"Notification",

		"ExtHostDebugService",

		"$acceptDebugSessionNameChanged",

		(Payload: any) => {
			const Rename = Wave8DebugRenameOf(
				Payload,
				"$acceptDebugSessionNameChanged",
			);

			return [Rename.Session, Rename.Name];
		},
	),

	"ExtHostDebugService$acceptDebugSessionNameChanged": CallRoute(
		"Notification",

		"ExtHostDebugService",

		"$acceptDebugSessionNameChanged",

		(Payload: any) => {
			const Rename = Wave8DebugRenameOf(
				Payload,
				"ExtHostDebugService$acceptDebugSessionNameChanged",
			);

			return [Rename.Session, Rename.Name];
		},
	),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave8DebugRenameNotificationRoutes,
);

// ===== Wave 9 power/comments/LF/auth/notebook trait callers (append-only) =====
//
// Comment-only status note for the routes above; no route definitions change.
// Earlier "no trait caller yet" notes in this file are superseded by these
// Mountain callers:
// - Auth: `Common::Authentication::Trait` now exposes
//   `GetSessionsFromChallenges`, `CreateSessionFromChallenges`,
//   `RegisterDynamicAuthProvider`, `RegisterXaaAuthProvider` and
//   `OnDidChangeDynamicAuthProviderTokens`, implemented by
//   `Environment/AuthenticationProvider.rs` over the
//   `ExtHostAuthentication$getSessionsFromChallenges`,
//   `$createSessionFromChallenges`, `$registerDynamicAuthProvider`,
//   `$registerXaaAuthProvider` and
//   `$onDidChangeDynamicAuthProviderTokens` routes; `CreateSession` now
//   forwards an `Options` object (or `{}`) to `$createSession`.
// - Notebook: `Common::Notebook::Trait` now exposes `SearchInNotebooks`,
//   `ExecuteCells` and `CancelCells`, implemented by
//   `Environment/NotebookProvider.rs` over
//   `ExtHostNotebook$searchInNotebooks`,
//   `ExtHostNotebookKernels$executeCells` and
//   `ExtHostNotebookKernels$cancelCells`.
// - Comments: `MainThreadServices` invokes
//   `CommentsProvider::SendCreateCommentThreadTemplate`,
//   `SendUpdateCommentThreadTemplate`, `SendDeleteCommentThread` and
//   `SendSetActiveComment` for template create/update, thread delete and
//   reveal; `$provideCommentingRanges`/`$toggleReaction` stay command-event
//   driven (Sky `Bridge/InstallComments.ts`).
// - Power: `Entry::Run` sends `ExtHostPower$onWillShutdown` before graceful
//   shutdown; `MainThreadServices::NotifySpeedLimit` is the exposed
//   `$onDidChangeSpeedLimit` sender; `$onDidSuspend`/`$onDidResume` come from
//   the Windows suspend/resume notification callback (or the wall/monotonic
//   clock-gap fallback on other platforms).
// ===== End Wave 9 power/comments/LF/auth/notebook trait callers =====

// ===== Wave 9 testing result serialization / diff reviver / cancel command (append-only) =====
//
// Comment-only status note; the Wave 8 testing routes above keep their wire
// shapes. The Wave 8 "Limits" notes about latest-diff-only replay and no
// Mountain cancel command are superseded:
// - `$acceptDiff` (`ExtHostTesting$acceptDiff` / `test.acceptDiff`): Mountain
//   `MainThreadTesting.publishDiff` now accumulates every published batch per
//   controller in `Feature.MainThread.Testing.Diffs`, and
//   `subscribeToDiffs` builds a full reviver batch — an
//   `IncrementPendingExtHosts` op, Add ops for every test item in
//   `Feature.MainThread.Testing.Items`, then every accumulated batch in
//   publish order — and sends it to this route. Sky `InstallTests.ReviveDiffOp`
//   revives every `TestsDiffOp` code (Add, Update, DocumentSynced,
//   Remove/Retire/IncrementPendingExtHosts/AddTag/RemoveTag).
// - `$cancelExtensionTestRun` (`ExtHostTesting$cancelExtensionTestRun` /
//   `test.cancelExtensionTestRun`): Mountain now has a standalone
//   `cancelExtensionTestRun` Track effect (`MainThreadTesting`, claimed in
//   `Generated/EffectClaims.rs`) reachable through
//   `DispatchFrontendCommand`. It sends this route and finalizes the matching
//   Mountain run record as `cancelled` (or every non-terminal run when no run
//   id is given): `phase: "Cancelled"`, `finishedAt`/`cancelledAt`,
//   `sky://tests/run-ended`, `ActiveRuns` removal, then
//   `PublishTestRunResults` (`ResultsPublished`). State machine:
//   `RunStarted -> Cancelled -> ResultsPublished`. Sky `InstallTests` forwards
//   the workbench `onDidCancelTestRun` event through that effect first and
//   falls back to a direct `cocoon:notify` when the effect route is absent.
// - `$publishTestResults` (`ExtHostTesting$publishTestResults`): Mountain
//   `SerializeTestRun` now fills each serialized task state's `messages` from
//   stored `$appendTestMessagesInRun` entries, attaches each task's stored
//   output buffers as `output`, and sets per-task `hasCoverage` from the
//   stored `$appendCoverage` entries naming that task (not run-wide).
// ===== End Wave 9 testing result serialization / diff reviver / cancel command =====

// ===== Wave 9 P2 callback senders / status bar / output visibility / Sky depth (append-only) =====
//
// Comment-only status note; the Wave 8 P2 routes above keep their wire shapes.
// Several Wave 8 "Limits" bullets are superseded:
// - `$acceptStaticEntries`: Mountain `StatusBarProvider` now replays every
//   `ActiveStatusBarItems` row through `ReplayStatusBarEntries` when the
//   Cocoon sidecar connects (and across the handshake window, idempotent by
//   `entryId`), so the ext host's static map no longer starts empty. Disposing
//   an entry still cannot remove the ext-host row: vanilla
//   `ExtHostStatusBar.$acceptStaticEntries` only inserts and
//   `mainThreadStatusBar.ts` ignores `removed` events, so this matches
//   upstream. Mountain's own `ActiveStatusBarItems` row is removed.
// - `$setVisibleChannel`: `RevealChannel` hides every other channel before
//   marking its target visible; `CloseChannel` and `DisposeChannel` report the
//   remaining visible channel (first `IsVisible` row by id) or `null` only when
//   none is visible, instead of always sending `null` on close and nothing on
//   dispose.
// - `$onMissingCsp`: `WebviewProvider::SetWebviewHTMLImpl` scans the HTML for
//   a `content-security-policy` token (case-insensitive substring, not an HTML
//   parser) and sends `ExtHostWebviews$onMissingCsp(handle, extensionId)` when
//   absent; best-effort, repeated per set.
// - `$onDidChangeActiveNativeWindowHandle`: `Binary/Main/AppLifecycle/Close.rs`
//   sends it on `WindowEvent::Focused` with the base64 Windows `HWND` bytes
//   (or `null` on blur and on non-Windows); there is no startup send, so the
//   ext host learns the handle on the first focus event.
// - `$acceptWorkspaceFolderLocations`: the `getWorkspaceFolderLocations` Track
//   effect (wire name of `MainThreadWorkspaceShape.$getWorkspaceFolderLocations`)
//   and workspace-folder updates send one `{ folder, locations }` row per
//   folder, with the folder URI as its only location (no
//   `FolderLocationService` in Mountain).
// - Task problem matchers: a local task whose definition declares a non-empty
//   `problemMatchers` list reports `hasDefinedMatchers: true` and sends
//   `$onDidStartTaskProblemMatchers` / `$onDidEndTaskProblemMatchers` around the
//   process lifetime; `hasErrors` is the exit code, not an output scan.
// - Still no Mountain sender (limits documented in the owning modules):
//   `$handleTextSearchResult` (no `$startTextSearch` route; text search returns
//   one result to Sky), `$provideShare` (no share service),
//   `$resolveTask`/`$resolveVariables`/`$findExecutable`/`$jsonTasksSupported`
//   (Mountain's task flow does not call the ext-host resolver helpers).
// - Sky: `InstallSearch` fans out one `search:findFiles` call per include glob
//   per folder (multi-glob queries), `InstallTasksAndDecorations` reports task
//   completion to Mountain through the `customExecutionComplete` effect on
//   `ITaskService.onDidStateChange` (and the direct execute return), and
//   `InstallEditorAndOutput.OutputHide` closes the Output view exactly like
//   upstream `MainThreadOutputService.$close`. Custom-editor backups/edits
//   (no hot-exit backup, no ext-host document text) and the `InstallSCM`
//   observables were handled by the wave-9 SCM/testing task and remain
//   documented limits where noted in those modules.
// ===== End Wave 9 P2 callback senders / status bar / output visibility / Sky depth =====

// ===== Wave 10 callbacks: tree-view/comment/diff/data-channel/profile/custom-editor/LF routes (append-only) =====
//
// Contract (compiled `extHost.protocol.ts` / `extHost*.ts` shapes):
// - Tree views: `ExtHostTreeViews$changeCheckboxState`,
//   `$changeCheckboxState` and `$treeView:checkboxChanged` (notification) ->
//   `ExtHostTreeViews.$changeCheckboxState(viewId, checkboxUpdates)`;
//   `ExtHostTreeViews$hasResolve` / `$hasResolve` (request) ->
//   `ExtHostTreeViews.$hasResolve(viewId)` and returns the boolean. Sky's
//   workbench `onDidChangeCheckboxState` is mirrored by Mountain's
//   `tree:checkboxChanged` IPC handler; `tree:hasResolve` is answered by the
//   same handler pair.
// - Comments: `ExtHostComments$updateCommentThread` / `$updateCommentThread` /
//   `comments.updateCommentThread` (request) ->
//   `ExtHostComments.$updateCommentThread(commentControllerHandle,
//   threadHandle, changes)` with `changes` forwarded as received. The
//   template-only `$updateCommentThreadTemplate` route above is unchanged.
// - Quick diff: `ExtHostQuickDiff$acceptSourceControlDiffInformation` /
//   `$acceptSourceControlDiffInformation` /
//   `quickDiff.acceptSourceControlDiffInformation` (notification) ->
//   `ExtHostQuickDiff.$acceptSourceControlDiffInformation(handle,
//   diffInformation | undefined)`. `undefined`/`null` clears the diff
//   information; an object is forwarded as `ITextEditorDiffInformation`.
// - Data channels (`ExtHostDataChannelsShape`, five callbacks):
//   `$onDidReceiveData(channelId, data)` (notification),
//   `$acceptLinkPresentationRules(rules)` (notification),
//   `$acceptLinkPresentation(handle, data)` (notification),
//   `$createLinkPresentationWatcher(handle, providerHandle, resource)`
//   (request, resolves the provider's initial presentation) and
//   `$disposeLinkPresentationWatcher(handle)` (notification). Handles are
//   numeric; the resource is normalized with `NormalizeUri`. Each has the
//   `ExtHostDataChannels$<method>` canonical key plus the bare `$<method>`
//   alias; the data-channel receive callback also accepts
//   `dataChannels.onDidReceiveData`.
// - Profile content: `ExtHostProfileContentHandlers$readProfile` /
//   `$readProfile` / `profileContent.readProfile` (request) ->
//   `$readProfile(id, idOrUri, token)`; `$saveProfile` (request) ->
//   `$saveProfile(id, name, content, token)`. `idOrUri` stays a string when
//   supplied as one and is normalized to URI components otherwise.
// - Custom editors (`ExtHostCustomEditorsShape`): the seven navigation
//   callbacks missing from the Wave 3 table are appended here:
//   `$resolveCustomTextEditorNavigation` (request),
//   `$disposeCustomTextEditorNavigation` (notification),
//   `$revealCustomTextEditorRange` (request),
//   `$captureCustomTextEditorViewState` (request),
//   `$restoreCustomTextEditorViewState` (request),
//   `$releaseCustomTextEditorViewState` (notification) and
//   `$revealCustomEditorOutlineSymbol` (request). `$resolveCustomEditorOutline`
//   already lives in the Wave 3 custom-editor table. Each has the canonical
//   `ExtHostCustomEditors$<method>` key and the bare `$<method>` alias.
// - Language features (`ExtHostLanguageFeaturesShape`):
//   `$supportsAutomaticNewSymbolNamesTriggerKind(handle)` (request),
//   `$setWordDefinitions(wordDefinitions)` (notification) and
//   `$acceptInlineCompletionsUnificationState(state)` (notification), each
//   with `ExtHostLanguageFeatures$<method>` and bare `$<method>` aliases.
// State machines: TreeViewRegistered -> CheckboxChanged -> ExtHostUpdated;
// CommentThreadUpdated -> UpdateCallbackRequested -> Reply;
// QuickDiffHandleCreated -> DiffInformationAccepted/Cleared;
// LinkPresentationProviderRegistered -> WatcherCreated ->
// PresentationAccepted/Disposed; ProfileHandlerRegistered -> ProfileRead/
// ProfileSaved -> Reply; CustomEditorResolved -> NavigationResolved ->
// RangeRevealed/ViewStateCaptured/Restored/Released; LFProviderRegistered ->
// TriggerKindProbed/WordDefinitionsAccepted/UnificationStateAccepted.

/** Reads a positional or named argument for one Wave 10 callback route. */
function Wave10ArgumentOf(Payload: any, Index: number, Key: string): any {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
}

/** Reads the first defined named argument from a list of aliases. */
function Wave10FirstOf(Payload: any, Index: number, Keys: string[]): any {
	for (const Key of Keys) {
		const Value = Wave10ArgumentOf(Payload, Index, Key);

		if (Value !== undefined) return Value;
	}

	return undefined;
}

/** Coerces a numeric handle (number or numeric string) for a Wave 10 route. */
function Wave10HandleOf(Value: any, Method: string): number {
	const Raw =
		typeof Value === "string" && /^\d+$/.test(Value)
			? Number(Value)
			: Value;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
}

/** Coerces an optional numeric value (version, symbol id, state id). */
function Wave10NumberOr(Value: any, Fallback: number): number {
	const Raw =
		typeof Value === "string" && /^-?\d+$/.test(Value)
			? Number(Value)
			: Value;

	return typeof Raw === "number" && Number.isFinite(Raw) ? Raw : Fallback;
}

/** Reads a boolean-ish value (`true`, `1`, `"true"`) with a default. */
function Wave10BooleanOr(Value: any, Fallback: boolean): boolean {
	if (typeof Value === "boolean") return Value;

	if (typeof Value === "number") return Value !== 0;

	if (typeof Value === "string") return Value === "true" || Value === "1";

	return Fallback;
}

/** Requires a non-empty view id from a positional array or named payload. */
function Wave10ViewIdOf(Payload: any, Method: string): string {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: Wave10FirstOf(Payload, 0, ["viewId", "treeViewId", "id"]);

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

/** Normalizes an optional URI-shaped argument to URI components. */
function Wave10UriOf(Value: any, Method: string): any {
	if (Value === undefined || Value === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	const Uri = NormalizeUri(Value);

	if (Uri === undefined || Uri === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
}

/** Reads the checkbox update list (`[{ treeItemHandle, newState }]`). */
function Wave10CheckboxUpdatesOf(Payload: any): any[] {
	const Raw = Wave10FirstOf(Payload, 1, [
		"checkboxUpdates",
		"updates",
		"checkboxUpdate",
	]);

	if (Array.isArray(Raw)) return Raw;

	if (Raw && typeof Raw === "object") return [Raw];

	return [];
}

/** Wave 10 tree-view checkbox-state route (notification). */
function Wave10TreeViewCheckboxRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$changeCheckboxState",

		Shape: "ExtHostTreeViews",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$changeCheckboxState";

			const ViewId = Wave10ViewIdOf(Payload, Method);

			const Updates = Wave10CheckboxUpdatesOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$changeCheckboxState(ViewId, Updates);
		},
	};
}

/** Wave 10 tree-view has-resolve route (request). */
function Wave10TreeViewHasResolveRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$hasResolve",

		Shape: "ExtHostTreeViews",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewId = Wave10ViewIdOf(Payload, "$hasResolve");

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$hasResolve(ViewId);
		},
	};
}

/** Wave 10 comment-thread update route (request). */
function Wave10CommentUpdateRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$updateCommentThread",

		Shape: "ExtHostComments",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$updateCommentThread";

			const ControllerHandle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, [
					"commentControllerHandle",
					"controllerHandle",
					"handle",
				]),
				Method,
			);

			const ThreadHandle = Wave10HandleOf(
				Wave10FirstOf(Payload, 1, [
					"threadHandle",
					"commentThreadHandle",
				]),
				Method,
			);

			const Changes = Wave10ArgumentOf(Payload, 2, "changes") ?? {};

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$updateCommentThread(
				ControllerHandle,
				ThreadHandle,
				Changes,
			);

			return undefined;
		},
	};
}

/** Wave 10 quick-diff diff-information route (notification). */
function Wave10QuickDiffDiffInformationRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptSourceControlDiffInformation",

		Shape: "ExtHostQuickDiff",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptSourceControlDiffInformation";

			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),
				Method,
			);

			let DiffInformation = Wave10ArgumentOf(
				Payload,
				1,
				"diffInformation",
			);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			// Accept string URIs from Mountain/Sky and normalize them to the
			// `UriComponents` the compiled `ExtHostQuickDiff` revives.
			if (
				DiffInformation &&
				typeof DiffInformation === "object" &&
				!Array.isArray(DiffInformation)
			) {
				const Normalized = { ...DiffInformation };

				if (typeof Normalized.original === "string") {
					Normalized.original = NormalizeUri(Normalized.original);
				}

				if (typeof Normalized.modified === "string") {
					Normalized.modified = NormalizeUri(Normalized.modified);
				}

				DiffInformation = Normalized;
			}

			await QuickDiff.$acceptSourceControlDiffInformation(
				Handle,
				DiffInformation === null ? undefined : DiffInformation,
			);
		},
	};
}

/** Wave 10 data-channel receive route (notification). */
function Wave10DataChannelReceiveRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidReceiveData",

		Shape: "ExtHostDataChannels",

		Run: async (Payload: any, State: ReverseState) => {
			const ChannelId = Wave10FirstOf(Payload, 0, [
				"channelId",
				"channel",
				"id",
			]);

			if (typeof ChannelId !== "string" || ChannelId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingChannelId:$onDidReceiveData`,
				);
			}

			const Data = Wave10ArgumentOf(Payload, 1, "data");

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$onDidReceiveData(ChannelId, Data);
		},
	};
}

/** Wave 10 link-presentation rules route (notification). */
function Wave10LinkPresentationRulesRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptLinkPresentationRules",

		Shape: "ExtHostDataChannels",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Array.isArray(Payload)
				? Payload[0]
				: Wave10FirstOf(Payload, 0, ["rules", "linkPresentationRules"]);

			const Rules = Array.isArray(Raw) ? Raw : [];

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$acceptLinkPresentationRules(Rules);
		},
	};
}

/** Wave 10 link-presentation data route (notification). */
function Wave10LinkPresentationAcceptRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptLinkPresentation",

		Shape: "ExtHostDataChannels",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptLinkPresentation";

			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),
				Method,
			);

			const Data = Wave10ArgumentOf(Payload, 1, "data");

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$acceptLinkPresentation(Handle, Data);
		},
	};
}

/** Wave 10 link-presentation watcher creation route (request). */
function Wave10LinkPresentationCreateWatcherRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$createLinkPresentationWatcher",

		Shape: "ExtHostDataChannels",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createLinkPresentationWatcher";

			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),
				Method,
			);

			const ProviderHandle = Wave10HandleOf(
				Wave10FirstOf(Payload, 1, [
					"providerHandle",
					"providerId",
				]),
				Method,
			);

			const Resource = Wave10UriOf(
				Wave10FirstOf(Payload, 2, ["resource", "uri"]),
				Method,
			);

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			return DataChannels.$createLinkPresentationWatcher(
				Handle,
				ProviderHandle,
				Resource,
			);
		},
	};
}

/** Wave 10 link-presentation watcher disposal route (notification). */
function Wave10LinkPresentationDisposeWatcherRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$disposeLinkPresentationWatcher",

		Shape: "ExtHostDataChannels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),
				"$disposeLinkPresentationWatcher",
			);

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$disposeLinkPresentationWatcher(Handle);
		},
	};
}

/** Wave 10 profile read route (request). */
function Wave10ProfileReadRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$readProfile",

		Shape: "ExtHostProfileContentHandlers",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$readProfile";

			const ID = Wave10FirstOf(Payload, 0, ["id", "handlerId"]);

			if (typeof ID !== "string" || ID.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandlerId:${Method}`,
				);
			}

			const TargetRaw = Wave10FirstOf(Payload, 1, [
				"idOrUri",
				"uri",
				"target",
			]);

			const Target =
				typeof TargetRaw === "string"
					? TargetRaw
					: Wave10UriOf(TargetRaw, Method);

			const Handlers = ProxyOf(
				State,
				"ExtHostProfileContentHandlers",
			);

			return Handlers.$readProfile(ID, Target, CancellationTokenStub);
		},
	};
}

/** Wave 10 profile save route (request). */
function Wave10ProfileSaveRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$saveProfile",

		Shape: "ExtHostProfileContentHandlers",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$saveProfile";

			const ID = Wave10FirstOf(Payload, 0, ["id", "handlerId"]);

			if (typeof ID !== "string" || ID.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandlerId:${Method}`,
				);
			}

			const Name = Wave10FirstOf(Payload, 1, ["name"]);

			const Content = Wave10FirstOf(Payload, 2, ["content"]);

			if (typeof Name !== "string" || typeof Content !== "string") {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProfileContent:${Method}`,
				);
			}

			const Handlers = ProxyOf(
				State,
				"ExtHostProfileContentHandlers",
			);

			return Handlers.$saveProfile(
				ID,
				Name,
				Content,
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 10 custom-editor navigation route (request). */
function Wave10CustomEditorNavigationRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$resolveCustomTextEditorNavigation",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$resolveCustomTextEditorNavigation";

			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				Method,
			);

			const ViewType = CustomEditorViewTypeOf(
				CustomEditorArgumentOf(Payload, 1, "viewType"),
				Method,
			);

			const Resource = CustomEditorResourceOf(
				CustomEditorArgumentOf(Payload, 2, "resource") ??
					CustomEditorArgumentOf(Payload, 2, "uri"),
				Method,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			return CustomEditors.$resolveCustomTextEditorNavigation(
				Handle,
				ViewType,
				Resource,
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 10 custom-editor navigation disposal route (notification). */
function Wave10CustomEditorNavigationDisposeRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$disposeCustomTextEditorNavigation",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$disposeCustomTextEditorNavigation",
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$disposeCustomTextEditorNavigation(Handle);
		},
	};
}

/** Wave 10 custom-editor range reveal route (request). */
function Wave10CustomEditorRevealRangeRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$revealCustomTextEditorRange",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$revealCustomTextEditorRange",
			);

			const Range = CustomEditorArgumentOf(Payload, 1, "range");

			const Selection = CustomEditorArgumentOf(
				Payload,
				2,
				"selection",
			);

			const PreserveFocus = Wave10BooleanOr(
				CustomEditorArgumentOf(Payload, 3, "preserveFocus"),
				false,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$revealCustomTextEditorRange(
				Handle,
				Range,
				Selection,
				PreserveFocus,
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 10 custom-editor view-state capture route (request). */
function Wave10CustomEditorCaptureViewStateRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$captureCustomTextEditorViewState",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$captureCustomTextEditorViewState",
			);

			const StateId = Wave10NumberOr(
				CustomEditorArgumentOf(Payload, 1, "stateId"),
				0,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$captureCustomTextEditorViewState(
				Handle,
				StateId,
			);
		},
	};
}

/** Wave 10 custom-editor view-state restore route (request). */
function Wave10CustomEditorRestoreViewStateRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$restoreCustomTextEditorViewState",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$restoreCustomTextEditorViewState",
			);

			const StateId = Wave10NumberOr(
				CustomEditorArgumentOf(Payload, 1, "stateId"),
				0,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$restoreCustomTextEditorViewState(
				Handle,
				StateId,
				CancellationTokenStub,
			);
		},
	};
}

/** Wave 10 custom-editor view-state release route (notification). */
function Wave10CustomEditorReleaseViewStateRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$releaseCustomTextEditorViewState",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$releaseCustomTextEditorViewState",
			);

			const StateId = Wave10NumberOr(
				CustomEditorArgumentOf(Payload, 1, "stateId"),
				0,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			CustomEditors.$releaseCustomTextEditorViewState(Handle, StateId);
		},
	};
}

/** Wave 10 custom-editor outline-symbol reveal route (request). */
function Wave10CustomEditorRevealOutlineSymbolRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$revealCustomEditorOutlineSymbol",

		Shape: "ExtHostCustomEditors",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),
				"$revealCustomEditorOutlineSymbol",
			);

			const Version = Wave10NumberOr(
				CustomEditorArgumentOf(Payload, 1, "version"),
				0,
			);

			const Symbol = Wave10NumberOr(
				CustomEditorArgumentOf(Payload, 2, "symbol") ??
					CustomEditorArgumentOf(Payload, 2, "id"),
				0,
			);

			const PreserveFocus = Wave10BooleanOr(
				CustomEditorArgumentOf(Payload, 3, "preserveFocus"),
				false,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$revealCustomEditorOutlineSymbol(
				Handle,
				Version,
				Symbol,
				PreserveFocus,
			);
		},
	};
}

/** Wave 10 LF new-symbol-names trigger-kind probe route (request). */
function Wave10LfSupportsTriggerKindRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$supportsAutomaticNewSymbolNamesTriggerKind",

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),
				"$supportsAutomaticNewSymbolNamesTriggerKind",
			);

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			return Features.$supportsAutomaticNewSymbolNamesTriggerKind(
				Handle,
			);
		},
	};
}

/** Wave 10 LF word-definitions route (notification). */
function Wave10LfSetWordDefinitionsRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$setWordDefinitions",

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Array.isArray(Payload)
				? Payload[0]
				: Wave10FirstOf(Payload, 0, [
						"wordDefinitions",
						"definitions",
					]);

			const Definitions = Array.isArray(Raw) ? Raw : [];

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			await Features.$setWordDefinitions(Definitions);
		},
	};
}

/** Wave 10 LF inline-completions unification-state route (notification). */
function Wave10LfUnificationStateRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$acceptInlineCompletionsUnificationState",

		Shape: "ExtHostLanguageFeatures",

		Run: async (Payload: any, State: ReverseState) => {
			const StateValue = Array.isArray(Payload)
				? Payload[0]
				: !Payload || typeof Payload !== "object"
					? Payload
					: "state" in Payload
						? Payload.state
						: Payload;

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			await Features.$acceptInlineCompletionsUnificationState(
				StateValue,
			);
		},
	};
}

/** Wave 10 callback notification routes. */
const Wave10CallbackNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostTreeViews$changeCheckboxState": Wave10TreeViewCheckboxRoute(),
	"$treeView:checkboxChanged": Wave10TreeViewCheckboxRoute(),
	"ExtHostQuickDiff$acceptSourceControlDiffInformation":
		Wave10QuickDiffDiffInformationRoute(),
	"ExtHostDataChannels$onDidReceiveData": Wave10DataChannelReceiveRoute(),
	"ExtHostDataChannels$acceptLinkPresentationRules":
		Wave10LinkPresentationRulesRoute(),
	"ExtHostDataChannels$acceptLinkPresentation":
		Wave10LinkPresentationAcceptRoute(),
	"ExtHostDataChannels$disposeLinkPresentationWatcher":
		Wave10LinkPresentationDisposeWatcherRoute(),
	"ExtHostCustomEditors$disposeCustomTextEditorNavigation":
		Wave10CustomEditorNavigationDisposeRoute(),
	"ExtHostCustomEditors$releaseCustomTextEditorViewState":
		Wave10CustomEditorReleaseViewStateRoute(),
	"ExtHostLanguageFeatures$setWordDefinitions":
		Wave10LfSetWordDefinitionsRoute(),
	"ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState":
		Wave10LfUnificationStateRoute(),
};

/** Wave 10 callback request routes. */
const Wave10CallbackRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostTreeViews$hasResolve": Wave10TreeViewHasResolveRoute(),
	"ExtHostComments$updateCommentThread": Wave10CommentUpdateRoute(),
	"ExtHostDataChannels$createLinkPresentationWatcher":
		Wave10LinkPresentationCreateWatcherRoute(),
	"ExtHostProfileContentHandlers$readProfile": Wave10ProfileReadRoute(),
	"ExtHostProfileContentHandlers$saveProfile": Wave10ProfileSaveRoute(),
	"ExtHostCustomEditors$resolveCustomTextEditorNavigation":
		Wave10CustomEditorNavigationRoute(),
	"ExtHostCustomEditors$revealCustomTextEditorRange":
		Wave10CustomEditorRevealRangeRoute(),
	"ExtHostCustomEditors$captureCustomTextEditorViewState":
		Wave10CustomEditorCaptureViewStateRoute(),
	"ExtHostCustomEditors$restoreCustomTextEditorViewState":
		Wave10CustomEditorRestoreViewStateRoute(),
	"ExtHostCustomEditors$revealCustomEditorOutlineSymbol":
		Wave10CustomEditorRevealOutlineSymbolRoute(),
	"ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind":
		Wave10LfSupportsTriggerKindRoute(),
};

// Workbench `mainThread*.js` caller spellings, Sky aliases and bare `$` names.
const Wave10CallbackAliases: Array<
	[Record<string, ReverseRoute>, string, string]
> = [
	[
		Wave10CallbackNotificationRoutes,
		"$changeCheckboxState",
		"ExtHostTreeViews$changeCheckboxState",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$acceptSourceControlDiffInformation",
		"ExtHostQuickDiff$acceptSourceControlDiffInformation",
	],
	[
		Wave10CallbackNotificationRoutes,
		"quickDiff.acceptSourceControlDiffInformation",
		"ExtHostQuickDiff$acceptSourceControlDiffInformation",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$onDidReceiveData",
		"ExtHostDataChannels$onDidReceiveData",
	],
	[
		Wave10CallbackNotificationRoutes,
		"dataChannels.onDidReceiveData",
		"ExtHostDataChannels$onDidReceiveData",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$acceptLinkPresentationRules",
		"ExtHostDataChannels$acceptLinkPresentationRules",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$acceptLinkPresentation",
		"ExtHostDataChannels$acceptLinkPresentation",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$disposeLinkPresentationWatcher",
		"ExtHostDataChannels$disposeLinkPresentationWatcher",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$disposeCustomTextEditorNavigation",
		"ExtHostCustomEditors$disposeCustomTextEditorNavigation",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$releaseCustomTextEditorViewState",
		"ExtHostCustomEditors$releaseCustomTextEditorViewState",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$setWordDefinitions",
		"ExtHostLanguageFeatures$setWordDefinitions",
	],
	[
		Wave10CallbackNotificationRoutes,
		"$acceptInlineCompletionsUnificationState",
		"ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState",
	],
	[
		Wave10CallbackRequestRoutes,
		"$hasResolve",
		"ExtHostTreeViews$hasResolve",
	],
	[
		Wave10CallbackRequestRoutes,
		"$updateCommentThread",
		"ExtHostComments$updateCommentThread",
	],
	[
		Wave10CallbackRequestRoutes,
		"comments.updateCommentThread",
		"ExtHostComments$updateCommentThread",
	],
	[
		Wave10CallbackRequestRoutes,
		"$createLinkPresentationWatcher",
		"ExtHostDataChannels$createLinkPresentationWatcher",
	],
	[
		Wave10CallbackRequestRoutes,
		"$readProfile",
		"ExtHostProfileContentHandlers$readProfile",
	],
	[
		Wave10CallbackRequestRoutes,
		"profileContent.readProfile",
		"ExtHostProfileContentHandlers$readProfile",
	],
	[
		Wave10CallbackRequestRoutes,
		"$saveProfile",
		"ExtHostProfileContentHandlers$saveProfile",
	],
	[
		Wave10CallbackRequestRoutes,
		"profileContent.saveProfile",
		"ExtHostProfileContentHandlers$saveProfile",
	],
	[
		Wave10CallbackRequestRoutes,
		"$resolveCustomTextEditorNavigation",
		"ExtHostCustomEditors$resolveCustomTextEditorNavigation",
	],
	[
		Wave10CallbackRequestRoutes,
		"$revealCustomTextEditorRange",
		"ExtHostCustomEditors$revealCustomTextEditorRange",
	],
	[
		Wave10CallbackRequestRoutes,
		"$captureCustomTextEditorViewState",
		"ExtHostCustomEditors$captureCustomTextEditorViewState",
	],
	[
		Wave10CallbackRequestRoutes,
		"$restoreCustomTextEditorViewState",
		"ExtHostCustomEditors$restoreCustomTextEditorViewState",
	],
	[
		Wave10CallbackRequestRoutes,
		"$revealCustomEditorOutlineSymbol",
		"ExtHostCustomEditors$revealCustomEditorOutlineSymbol",
	],
	[
		Wave10CallbackRequestRoutes,
		"$supportsAutomaticNewSymbolNamesTriggerKind",
		"ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind",
	],
];

for (const [Table, Alias, Canonical] of Wave10CallbackAliases) {
	const Route = Table[Canonical];

	if (Route) Table[Alias] = Route;
}

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave10CallbackNotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave10CallbackRequestRoutes,
);
// ===== End Wave 10 callbacks: tree-view/comment/diff/data-channel/profile/custom-editor/LF routes =====

// ===== Wave 10: URI openers ($canOpenUri / opener open requests) (append-only) =====
//
// Contract (verified against the compiled
// `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostUriOpener.js`):
// - `ExtHostUriOpeners.$canOpenUri(id, uriComponents, token)` looks up the
//   registered opener by id, revives `uriComponents` with `URI.revive`, awaits
//   `opener.canOpenExternalUri(uri, token)` and returns either a numeric
//   `ExternalUriOpenerPriority` or `{ priority, targetUri }`. Unknown ids and
//   opener exceptions reject; `uriComponents` is a `{ scheme, authority, path,
//   query, fragment }` record (strings are normalized with `NormalizeUri`).
// - `ExtHostUriOpeners.$openUri(id, context, token)` revives
//   `context.resolvedUri` and `context.sourceUri` and awaits
//   `opener.openExternalUri(resolvedUri, { sourceUri, viewColumn }, token)`.
// - Requests `ExtHostUriOpeners$canOpenUri`, `$canOpenUri`,
//   `ExtHostUriOpeners$openUri` and `$openUri` are the Mountain-callable
//   aliases. Mountain `NativeHost/OpenExternal` sends the request form so a
//   failed opener call rejects back to the caller instead of being swallowed;
//   the Wave 4 note above that `NativeHost/OpenExternal` sends
//   `url:openExternal` is superseded by this section: it now sends
//   `ExtHostUriOpeners$canOpenUri` first and then the `ExtHostUriOpeners$openUri`
//   request. The `url:openExternal` notification route above stays unchanged
//   for older senders.
// - State machine: `Registered` (opener entry written to
//   `Feature.MainThread.Services.UriOpeners` with `state: "Registered"`) ->
//   `CandidateListed` (Mountain lists the scheme's openers and records the
//   attempt in `Feature.MainThread.Services.UriOpenAttempts`) ->
//   `CanOpenEvaluated` (`$canOpenUri` results ranked by priority: None=0,
//   Option=1, Default=2, Preferred=3) -> `Opened` (`$openUri` succeeded or the
//   opener's `targetUri` was opened) or `OpenFailed`.
// - Limits: a missing opener id or URI rejects with `InvalidArgument`; Mountain
//   has no quick-pick prompt for several equal `Default` openers, so the first
//   candidate in registration order wins; a `$canOpenUri` failure excludes that
//   opener and the OS default opener remains the fallback.
function Wave10UriOpenerIdOf(Payload: any, Method: string): string {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.id ?? Payload?.openerId ?? Payload?.openerID);

	const Id =
		typeof Raw === "string"
			? Raw
			: Raw !== undefined && Raw !== null
				? String(Raw)
				: "";

	if (!Id) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingOpenerId:${Method}`,
		);
	}

	return Id;
}

/** Extracts and normalizes the URI of a `$canOpenUri` payload. */
function Wave10UriOpenerUriOf(Payload: any, Method: string): any {
	let Raw: any;

	if (Array.isArray(Payload)) {
		Raw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload.uriComponents ??
			Payload.uri ??
			Payload.sourceUri ??
			Payload.resource ??
			Payload.resolvedUri ??
			Payload.url;

		if (
			Raw === undefined &&
			(typeof Payload.scheme === "string" ||
				typeof Payload.href === "string" ||
				typeof Payload.external === "string" ||
				typeof Payload.path === "string")
		) {
			Raw = Payload;
		}
	} else {
		Raw = Payload;
	}

	if (Raw === undefined || Raw === null || Raw === "") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return NormalizeUri(Raw);
}

/** Builds the `$canOpenUri` argument list. */
function Wave10CanOpenUriArgs(Payload: any): unknown[] {
	const Id = Wave10UriOpenerIdOf(Payload, "ExtHostUriOpeners$canOpenUri");

	const Uri = Wave10UriOpenerUriOf(Payload, "ExtHostUriOpeners$canOpenUri");

	return [Id, Uri, CancellationTokenStub];
}

/** Builds the `$openUri` argument list (`{ resolvedUri, sourceUri, viewColumn }`). */
function Wave10OpenUriArgs(Payload: any): unknown[] {
	const Id = Wave10UriOpenerIdOf(Payload, "ExtHostUriOpeners$openUri");

	const Context =
		Payload &&
		typeof Payload === "object" &&
		!Array.isArray(Payload) &&
		Payload.context &&
		typeof Payload.context === "object"
			? Payload.context
			: Payload;

	const ResolvedRaw = Array.isArray(Payload)
		? Payload[1]
		: (Context?.resolvedUri ??
			Context?.uri ??
			Context?.url ??
			Payload?.uri ??
			Payload?.resolvedUri);

	if (
		ResolvedRaw === undefined ||
		ResolvedRaw === null ||
		ResolvedRaw === ""
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingUri:ExtHostUriOpeners$openUri",
		);
	}

	const SourceRaw = Array.isArray(Payload)
		? (Payload[2] ?? ResolvedRaw)
		: (Context?.sourceUri ?? Payload?.sourceUri ?? ResolvedRaw);

	const ViewColumn =
		typeof Context?.viewColumn === "number"
			? Context.viewColumn
			: typeof Payload?.viewColumn === "number"
				? Payload.viewColumn
				: -1;

	return [
		Id,

		{
			resolvedUri: NormalizeUri(ResolvedRaw),
			sourceUri: NormalizeUri(SourceRaw),
			viewColumn: ViewColumn,
		},

		CancellationTokenStub,
	];
}

/** Builds one request route on `ExtHostUriOpeners`. */
function Wave10UriOpenerRequestRoute(
	Proxy: string,
	Build: (Payload: any) => unknown[],
): ReverseRoute {
	return {
		Kind: "Request",

		Proxy,

		Shape: "ExtHostUriOpeners",

		Run: async (Payload: any, State: ReverseState) => {
			const Openers = ProxyOf(State, "ExtHostUriOpeners");

			return Openers[Proxy](...Build(Payload));
		},
	};
}

/** Wave 10 reverse requests for external URI opener evaluation and opening. */
const Wave10UriOpenerRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostUriOpeners$canOpenUri": Wave10UriOpenerRequestRoute(
		"$canOpenUri",
		Wave10CanOpenUriArgs,
	),

	$canOpenUri: Wave10UriOpenerRequestRoute(
		"$canOpenUri",
		Wave10CanOpenUriArgs,
	),

	"ExtHostUriOpeners$openUri": Wave10UriOpenerRequestRoute(
		"$openUri",
		Wave10OpenUriArgs,
	),

	$openUri: Wave10UriOpenerRequestRoute("$openUri", Wave10OpenUriArgs),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave10UriOpenerRequestRoutes,
);

// ===== End Wave 10: URI openers ($canOpenUri / opener open requests) =====

// ===== Wave 10: extension activation (`$activate`, append-only) =====
//
// Adds the request route for `ExtHostExtensionServiceShape.$activate`
// (`$activate(extensionId: ExtensionIdentifier, reason:
// ExtensionActivationReason): Promise<boolean>`, verified against the compiled
// `extHostExtensionService.js` and the Water `Target/Protocol.json#shapeSignatures`
// `$activate` row). Mountain `ActivateExtension` sends this route with the real
// extension id so only that extension (and its dependencies) is activated,
// instead of fanning out `$activateByEvent` to every extension that shares an
// activation event. The boolean reply is forwarded to Mountain: `true` when the
// ext host knows the extension in its `myRegistry` and attempted activation,
// `false` when the ext host ignored an unknown id.
//
// Limits: activation failures inside the ext host are reported through the
// `$onExtensionActivationError` main-thread callback, not as a rejected
// `$activate` reply; Mountain records those separately. The first argument is
// sent as a string because `ExtensionIdentifier.toKey` accepts a string and
// `$activate` only passes it to registry lookups (`getExtensionDescription`).

/** Extracts the extension id from a `$activate` payload. */
function Wave10ActivateExtensionIDOf(Payload: any): string {
	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw = Payload[0];
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.extensionId ?? Payload.id ?? Payload.extension;
	}

	const ID =
		typeof Raw === "string"
			? Raw
			: Raw && typeof Raw === "object"
				? (Raw.value ?? Raw.id)
				: undefined;

	if (typeof ID !== "string" || ID.trim().length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingExtensionId:$activate",
		);
	}

	return ID;
}

/** Builds the vanilla `ExtensionActivationReason` for `$activate`. */
function Wave10ActivateReasonOf(
	Payload: any,

	ExtensionID: string,
): {
	startup: boolean;

	extensionId: { value: string };

	activationEvent: string;
} {
	const RawReason = Array.isArray(Payload)
		? Payload[1]
		: Payload && typeof Payload === "object"
			? Payload.reason
			: undefined;

	const ReasonObject =
		RawReason && typeof RawReason === "object" && !Array.isArray(RawReason)
			? RawReason
			: {};

	const Event =
		typeof RawReason === "string"
			? RawReason
			: typeof ReasonObject.activationEvent === "string"
				? ReasonObject.activationEvent
				: "*";

	const RootID =
		typeof ReasonObject.extensionId === "string"
			? ReasonObject.extensionId
			: ReasonObject.extensionId &&
				  typeof ReasonObject.extensionId === "object" &&
				  typeof ReasonObject.extensionId.value === "string"
				? ReasonObject.extensionId.value
				: ExtensionID;

	return {
		startup: ReasonObject.startup === true,

		extensionId: { value: RootID },

		activationEvent: Event,
	};
}

const Wave10ActivateRoute: ReverseRoute = {
	Kind: "Request",

	Proxy: "$activate",

	Run: async (Payload: any, State: ReverseState) => {
		const ExtensionID = Wave10ActivateExtensionIDOf(Payload);

		const Reason = Wave10ActivateReasonOf(Payload, ExtensionID);

		const ExtensionService = ProxyOf(
			State,

			"ExtHostExtensionService",
		);

		return ExtensionService.$activate(ExtensionID, Reason);
	},

	Shape: "ExtHostExtensionService",
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	{ "$activate": Wave10ActivateRoute },
);
// ===== End Wave 10: extension activation =====

// ===== Wave 10: embedding-model notifications and AI settings search (append-only) =====
//
// Contract (verified against the compiled
// `vs/workbench/api/common/extHostEmbedding.js`, `extHostEmbeddingVector.js`,
// `extHostAiSettingsSearch.js` and `extHost.protocol.js`):
// - `ExtHostEmbeddings$acceptEmbeddingModels(models)` (notification, alias
//   `$acceptEmbeddingModels`) -> `ExtHostEmbeddings.$acceptEmbeddingModels(
//   models)`: replaces the ext host's `_allKnownModels` set and fires
//   `vscode.lm.onDidChangeEmbeddingModels` (`vscode.lm.embeddingModels`).
//   `models` is a `string[]` of registered embedding-model identifiers
//   (vanilla `MainThreadEmbeddings` sends
//   `Array.from(embeddingsService.allProviders)`). Mountain sends it from
//   `MainThreadLanguageModels::RefreshEmbeddingModelSet` after
//   `registerEmbeddingProvider` / `unregisterEmbeddingProvider` (and the
//   `LanguageModel::RegisterEmbeddingsProvider` trait path) when the model-id
//   set differs from the last announced set. State machine:
//   ProviderRegistered -> ModelsChanged -> Notified.
// - `ExtHostAiSettingsSearch$startSearch(handle, query, option, token)`
//   (request, alias `$startSearch`) ->
//   `ExtHostAiSettingsSearch.$startSearch(handle, query, option, token)`: runs
//   the registered settings-search provider; `handle` is required, `query`
//   defaults to `""`, `option` defaults to `{ embeddingsOnly: false, limit: 5 }`
//   (vanilla `AiSettingsSearchService.MAX_PICKS`). The ext host streams results
//   back through the existing `handleSearchResult` MainThread effect. Mountain
//   sends it from the `startAiSettingsSearch` Track effect in
//   `MainThreadLanguageModels` to every registered settings-search provider;
//   state machine: ProviderRegistered -> SearchStarted -> ResultsStreamed.
// - Limits: Sky's `InstallSearch` bridge dispatches `startAiSettingsSearch`
//   through `DispatchFrontendCommand` (the workbench settings editor reaches
//   the sender through that effect); the `token` argument is the
//   request-scoped `CancellationTokenStub`, but Mountain's fan-out does not
//   link its `searchId` cancel dispatch to the in-flight `$startSearch`
//   request, so cancelling stops only further providers. A failed
//   per-provider `$startSearch` is skipped by Mountain and absent from the
//   returned provider list; results are not awaited by the sender (they
//   arrive asynchronously through `handleSearchResult`).

/** Normalizes the `$acceptEmbeddingModels` payload into a model-id list. */
function Wave10EmbeddingModelsOf(Payload: any): string[] {
	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw =
			Payload.length === 1 && Array.isArray(Payload[0])
				? Payload[0]
				: Payload;
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.models ?? Payload.value ?? [];
	}

	const Items = Array.isArray(Raw) ? Raw : [];

	const Models: string[] = [];

	for (const Each of Items) {
		const Model =
			typeof Each === "string"
				? Each
				: (Each?.model ?? Each?.id ?? Each?.value);

		if (
			typeof Model === "string" &&
			Model.length > 0 &&
			!Models.includes(Model)
		) {
			Models.push(Model);
		}
	}

	return Models;
}

/** Builds the `$startSearch` argument list. */
function Wave10StartSearchArgs(Payload: any): unknown[] {
	const Handle = Wave5HandleOf(
		Wave5ArgumentOf(Payload, 0, "handle"),

		"ExtHostAiSettingsSearch$startSearch",
	);

	const QueryRaw = Wave5ArgumentOf(Payload, 1, "query");

	const Option =
		Wave5ArgumentOf(Payload, 2, "option") ??
		Wave5ArgumentOf(Payload, 2, "options") ?? {
			embeddingsOnly: false,

			limit: 5,
		};

	return [
		Handle,
		typeof QueryRaw === "string" ? QueryRaw : "",
		Option,
		CancellationTokenStub,
	];
}

/** Builds one request route on `ExtHostAiSettingsSearch`. */
function Wave10StartSearchRoute(): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$startSearch",

		Shape: "ExtHostAiSettingsSearch",

		Run: async (Payload: any, State: ReverseState) => {
			const Settings = ProxyOf(State, "ExtHostAiSettingsSearch");

			return Settings.$startSearch(...Wave10StartSearchArgs(Payload));
		},
	};
}

/** Wave 10 embedding-model notification routes. */
const Wave10EmbeddingNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostEmbeddings$acceptEmbeddingModels": {
		Kind: "Notification",

		Proxy: "$acceptEmbeddingModels",

		Shape: "ExtHostEmbeddings",

		Run: async (Payload: any, State: ReverseState) => {
			const Embeddings = ProxyOf(State, "ExtHostEmbeddings");

			await Embeddings.$acceptEmbeddingModels(
				Wave10EmbeddingModelsOf(Payload),
			);

			return undefined;
		},
	},

	$acceptEmbeddingModels: {
		Kind: "Notification",

		Proxy: "$acceptEmbeddingModels",

		Shape: "ExtHostEmbeddings",

		Run: async (Payload: any, State: ReverseState) => {
			const Embeddings = ProxyOf(State, "ExtHostEmbeddings");

			await Embeddings.$acceptEmbeddingModels(
				Wave10EmbeddingModelsOf(Payload),
			);

			return undefined;
		},
	},
};

/** Wave 10 AI settings-search request routes. */
const Wave10StartSearchRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostAiSettingsSearch$startSearch": Wave10StartSearchRoute(),

	$startSearch: Wave10StartSearchRoute(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave10EmbeddingNotificationRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave10StartSearchRequestRoutes,
);

// ===== End Wave 10: embedding-model notifications and AI settings search =====

// ===== Wave 10: notebook serializer save and two-way callbacks (append-only) =====
//
// ## Contract
//
// Routes for the notebook MainThread/ExtHost pairs that Mountain now calls,
// verified against the compiled `extHostNotebook*.js`:
//
// - `ExtHostNotebook$saveNotebook` (alias `$saveNotebook`,
//   `notebook.saveNotebook`): request -> `ExtHostNotebook.$saveNotebook(
//   handle, uriComponents, versionId, options, token)`. The reply is the
//   file-stat DTO (`Wave7JsonSafe`), or the ext host's `NotebookSaveError`/
//   `FileOperationError` rejection.
// - `ExtHostNotebookKernels$provideKernelSourceActions` (alias
//   `$provideKernelSourceActions`, `notebook.provideKernelSourceActions`):
//   request -> `ExtHostNotebookKernels.$provideKernelSourceActions(handle,
//   token)`; answers the `NotebookKernelSourceAction` DTO array (empty when
//   the provider handle is unknown).
// - `ExtHostNotebookKernels$provideVariables` (alias `$provideVariables`,
//   `notebook.provideVariables`): request ->
//   `ExtHostNotebookKernels.$provideVariables(handle, requestId,
//   notebookUri, parentId, kind, start, token)`; a null/absent `parentId`
//   is passed as `undefined` (root request), `kind` defaults to `"indexed"`,
//   and the ext host streams each variable back through `$receiveVariable`.
// - `ExtHostNotebookRenderers$postRendererMessage` (alias
//   `$postRendererMessage`, `notebook.postRendererMessage`): notification ->
//   `ExtHostNotebookRenderers.$postRendererMessage(editorId, rendererId,
//   message)`.
// - `$acceptEditorViewColumns`: unprefixed alias for the existing
//   `ExtHostNotebookEditors$acceptEditorViewColumns(data)` route; the bare
//   `$acceptModelChanged`, `$acceptDirtyStateChanged`, `$acceptModelSaved`
//   and `$acceptEditorPropertiesChanged` names stay owned by the
//   text-document / editor routes.
//
// State machine: Opened -> Hydrated -> Edited -> Saved -> Closed. Mountain
// `MainThreadNotebooks` (`trySaveNotebook` -> `SaveNotebook`) sends
// `ExtHostNotebook$notebookToData` with the stored cells and passes the
// resulting bytes to Sky's `sky://workspace/save`; kernel source actions and
// variables are pulled through the two kernel routes above; renderer
// messages are sent through `$postRendererMessage`.
//
// Limits:
// - `ExtHostNotebookKernels$provideVariables` is fire-and-await: its reply
//   is `undefined` and variables arrive later through the existing
//   `receiveVariable` notification route, so a caller reading only the reply
//   sees no variables.
// - `ExtHostNotebook$saveNotebook` passes through the vanilla ext-host save
//   (the ext host serializes and writes through its own file system);
//   Mountain's own save path uses `$notebookToData` instead.

const Wave10NotebookRequestRoutes: Record<string, ReverseRoute> = {
	"ExtHostNotebook$saveNotebook": {
		Kind: "Request",

		Proxy: "$saveNotebook",

		Shape: "ExtHostNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$saveNotebook",
			);

			const UriRaw =
				Wave5ArgumentOf(Payload, 1, "uri") ??
				Wave5ArgumentOf(Payload, 1, "uriComponents");

			const VersionId =
				Wave5ArgumentOf(Payload, 2, "versionId") ?? 0;

			const Options = Wave5ArgumentOf(Payload, 3, "options") ?? {};

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$saveNotebook(
				Handle,

				NormalizeUri(UriRaw),

				VersionId,

				Options,

				CancellationTokenStub,
			);

			return Wave7JsonSafe(Answer);
		},
	},

	"ExtHostNotebookKernels$provideKernelSourceActions": {
		Kind: "Request",

		Proxy: "$provideKernelSourceActions",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$provideKernelSourceActions",
			);

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			return Kernels.$provideKernelSourceActions(
				Handle,

				CancellationTokenStub,
			);
		},
	},

	"ExtHostNotebookKernels$provideVariables": {
		Kind: "Request",

		Proxy: "$provideVariables",

		Shape: "ExtHostNotebookKernels",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave5HandleOf(
				Wave5ArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$provideVariables",
			);

			const RequestId =
				Wave5ArgumentOf(Payload, 1, "requestId") ?? "";

			const UriRaw =
				Wave5ArgumentOf(Payload, 2, "notebookUri") ??
				Wave5ArgumentOf(Payload, 2, "uri");

			const ParentRaw = Wave5ArgumentOf(Payload, 3, "parentId");

			const ParentId =
				ParentRaw === null || ParentRaw === undefined
					? undefined
					: ParentRaw;

			const KindRaw = Wave5ArgumentOf(Payload, 4, "kind");

			const Kind =
				KindRaw === "named" || KindRaw === "indexed"
					? KindRaw
					: "indexed";

			const Start = Wave5ArgumentOf(Payload, 5, "start") ?? 0;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			await Kernels.$provideVariables(
				Handle,

				RequestId,

				NormalizeUri(UriRaw),

				ParentId,

				Kind,

				Start,

				CancellationTokenStub,
			);

			return undefined;
		},
	},
};

const Wave10NotebookNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostNotebookRenderers$postRendererMessage": {
		Kind: "Notification",

		Proxy: "$postRendererMessage",

		Shape: "ExtHostNotebookRenderers",

		Run: async (Payload: any, State: ReverseState) => {
			const EditorId =
				Wave5ArgumentOf(Payload, 0, "editorId") ?? "";

			const RendererId =
				Wave5ArgumentOf(Payload, 1, "rendererId") ?? "";

			const Message = Wave5ArgumentOf(Payload, 2, "message");

			const Renderers = ProxyOf(State, "ExtHostNotebookRenderers");

			await Renderers.$postRendererMessage(
				EditorId,

				RendererId,

				Message,
			);

			return undefined;
		},
	},
};

Wave10NotebookRequestRoutes["$saveNotebook"] =
	Wave10NotebookRequestRoutes["ExtHostNotebook$saveNotebook"];

Wave10NotebookRequestRoutes["notebook.saveNotebook"] =
	Wave10NotebookRequestRoutes["ExtHostNotebook$saveNotebook"];

Wave10NotebookRequestRoutes["$provideKernelSourceActions"] =
	Wave10NotebookRequestRoutes[
		"ExtHostNotebookKernels$provideKernelSourceActions"
	];

Wave10NotebookRequestRoutes["notebook.provideKernelSourceActions"] =
	Wave10NotebookRequestRoutes[
		"ExtHostNotebookKernels$provideKernelSourceActions"
	];

Wave10NotebookRequestRoutes["$provideVariables"] =
	Wave10NotebookRequestRoutes[
		"ExtHostNotebookKernels$provideVariables"
	];

Wave10NotebookRequestRoutes["notebook.provideVariables"] =
	Wave10NotebookRequestRoutes[
		"ExtHostNotebookKernels$provideVariables"
	];

Wave10NotebookNotificationRoutes["$postRendererMessage"] =
	Wave10NotebookNotificationRoutes[
		"ExtHostNotebookRenderers$postRendererMessage"
	];

Wave10NotebookNotificationRoutes["notebook.postRendererMessage"] =
	Wave10NotebookNotificationRoutes[
		"ExtHostNotebookRenderers$postRendererMessage"
	];

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave10NotebookRequestRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave10NotebookNotificationRoutes,
);

// Bare `$acceptEditorViewColumns` alias for the existing prefixed notebook
// editor route; the prefixed route body is reused.
Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	{
		"$acceptEditorViewColumns":
			ReverseNotifications[
				"ExtHostNotebookEditors$acceptEditorViewColumns"
			],
	},
);

// ===== End Wave 10: notebook serializer save and two-way callbacks =====

// ===== Wave 11: window focus/active state routes (task-113) =====
//
// ## Contract
//
// - `$onDidChangeWindowFocus` / `ExtHostWindow$onDidChangeWindowFocus`
//   (notification) -> `ExtHostWindow.$onDidChangeWindowFocus(value: boolean)`.
// - `$onDidChangeWindowActive` / `ExtHostWindow$onDidChangeWindowActive`
//   (notification) -> `ExtHostWindow.$onDidChangeWindowActive(value: boolean)`.
// - Signatures are verified against the compiled `extHostWindow.js`
//   (`$onDidChangeWindowFocus(value)` / `$onDidChangeWindowActive(value)` call
//   `onDidChangeWindowProperty` for `focused` / `active`) and the compiled
//   `mainThreadWindow.js` callers (`hostService.onDidChangeFocus` ->
//   `$onDidChangeWindowFocus`, `userActivityService.onDidChangeIsActive` ->
//   `$onDidChangeWindowActive`).
// - Each payload accepts a bare boolean, `[value]` or a named object
//   (`{ focused }` / `{ active }`, also `value`, `isFocused`, `isActive`);
//   non-boolean strings/numbers are coerced, anything else is `false`.
// - Mountain `Binary/Main/AppLifecycle/Close.rs` sends both notifications from
//   the main window's Tauri `WindowEvent::Focused`: the workspace
//   `WindowStateDTO` is updated (`IsFocused`, with `IsActive` derived from it)
//   and each notification is sent only when its flag changed. State machine:
//   Focused -> Active/Inactive -> Notified. `$getInitialState` (Cocoon
//   `Protocol/MainContext` -> Mountain `WindowUI.rs` `getInitialState`) reads
//   the same recorded state.
//
// ## Limits
//
// - Only the main window is tracked; Tauri's `Focused` is the only signal, so
//   `active` mirrors `focused` and occlusion/minimize or auxiliary-window focus
//   changes are not reported.
// - A notification is dropped when Cocoon is disconnected; the ext host reads
//   the current state through `$getInitialState` when it connects.

/** Normalizes one Wave 11 window focus/active boolean payload. */
function Wave11WindowFlagOf(Payload: any, Key: string): boolean {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: Payload && typeof Payload === "object"
			? (Payload[Key] ??
				Payload[Key === "focused" ? "isFocused" : "isActive"] ??
				Payload.value)
			: Payload;

	if (typeof Raw === "boolean") return Raw;

	if (typeof Raw === "string") return Raw === "true";

	if (typeof Raw === "number") return Raw !== 0;

	return false;
}

/** Wave 11 window focus/active notification routes. */
const Wave11WindowStateNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidChangeWindowFocus: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowFocus",

		(Payload: any) => [Wave11WindowFlagOf(Payload, "focused")],
	),

	"ExtHostWindow$onDidChangeWindowFocus": CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowFocus",

		(Payload: any) => [Wave11WindowFlagOf(Payload, "focused")],
	),

	$onDidChangeWindowActive: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowActive",

		(Payload: any) => [Wave11WindowFlagOf(Payload, "active")],
	),

	"ExtHostWindow$onDidChangeWindowActive": CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowActive",

		(Payload: any) => [Wave11WindowFlagOf(Payload, "active")],
	),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave11WindowStateNotificationRoutes,
);

// ===== End Wave 11: window focus/active state routes =====

// ===== Wave 11: editor-inset reverse callbacks (append-only) =====
//
// Contract (verified against the compiled `extHostCodeInsets.js`,
// `mainThreadCodeInsets.js`, `extHost.protocol.js` and the ext-host protocol
// source):
// - `ExtHostEditorInsetsShape.$onDidDispose(handle)` is called by the main
//   thread when the editor hosting an inset goes away (model change/dispose).
//   Routes `ExtHostEditorInsets$onDidDispose`, `$onDidDispose` and
//   `editorInsets.onDidDispose` (notification) ->
//   `ExtHostEditorInsets.$onDidDispose(handle)`.
// - `ExtHostEditorInsetsShape.$onDidReceiveMessage(handle, message)` is called
//   by the main thread for a message posted inside an inset webview. Routes
//   `ExtHostEditorInsets$onDidReceiveMessage` and
//   `editorInsets.onDidReceiveMessage` (notification) ->
//   `ExtHostEditorInsets.$onDidReceiveMessage(handle, message)`.
// - The bare `$onDidReceiveMessage` key was historically mapped to
//   `ExtHostWebviews.$onMessage(handle, json, buffers)`. It stays the webview
//   route for unmarked payloads; a payload carrying
//   `shape: "ExtHostEditorInsets"`, `inset: true`, `editorInset: true` or
//   `kind: "editorInset"` is routed to
//   `ExtHostEditorInsets.$onDidReceiveMessage` instead. This preserves the
//   existing webview senders while letting an inset sender use the bare
//   workbench spelling.
// - Handles are numeric (`Wave10HandleOf` accepts numeric strings); a missing
//   handle rejects with `InvalidArgument`. The inset `message` is forwarded
//   as-is (no webview buffer envelope, matching
//   `mainThreadCodeInsets.$onDidReceiveMessage(handle, msg.message)`).
// - State machine: `InsetCreated -> MessageDelivered | DisposedNotified`.
//   The Sky bridge sends the canonical keys from `InstallEditorOperations`;
//   Mountain's `MainThreadEditors` emits the matching `sky://editor/inset-*`
//   channels.

/** Whether a bare `$onDidReceiveMessage` payload addresses an editor inset. */
function Wave11IsInsetMessagePayload(Payload: any): boolean {
	if (!Payload || typeof Payload !== "object" || Array.isArray(Payload)) {
		return false;
	}

	return (
		Payload.shape === "ExtHostEditorInsets" ||
		Payload.inset === true ||
		Payload.editorInset === true ||
		Payload.kind === "editorInset"
	);
}

/** Reads the inset message argument (`[handle, message]` or `{ handle, message }`). */
function Wave11InsetMessageOf(Payload: any): unknown {
	return Wave10ArgumentOf(Payload, 1, "message");
}

/** Builds the `ExtHostEditorInsets.$onDidReceiveMessage(handle, message)` route. */
function Wave11InsetMessageRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidReceiveMessage",

		Shape: "ExtHostEditorInsets",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),

				"ExtHostEditorInsets$onDidReceiveMessage",
			);

			const Insets = ProxyOf(State, "ExtHostEditorInsets");

			await Insets.$onDidReceiveMessage(
				Handle,

				Wave11InsetMessageOf(Payload),
			);
		},
	};
}

/** Builds the `ExtHostEditorInsets.$onDidDispose(handle)` route. */
function Wave11InsetDisposeRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidDispose",

		Shape: "ExtHostEditorInsets",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = Wave10HandleOf(
				Wave10FirstOf(Payload, 0, ["handle"]),

				"ExtHostEditorInsets$onDidDispose",
			);

			const Insets = ProxyOf(State, "ExtHostEditorInsets");

			await Insets.$onDidDispose(Handle);
		},
	};
}

/**
 * Shape-aware bare `$onDidReceiveMessage`: inset-marked payloads go to
 * `ExtHostEditorInsets.$onDidReceiveMessage`; everything else keeps the
 * existing `ExtHostWebviews.$onMessage` delivery.
 */
function Wave11OnDidReceiveMessageRoute(): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onMessage",

		Shape: "ExtHostWebviews",

		Run: async (Payload: any, State: ReverseState) => {
			if (Wave11IsInsetMessagePayload(Payload)) {
				const Handle = Wave10HandleOf(
					Wave10FirstOf(Payload, 0, ["handle"]),

					"ExtHostEditorInsets$onDidReceiveMessage",
				);

				const Insets = ProxyOf(State, "ExtHostEditorInsets");

				await Insets.$onDidReceiveMessage(
					Handle,

					Wave11InsetMessageOf(Payload),
				);

				return undefined;
			}

			return DeliverWebviewMessage(
				Payload,
				State,
				"$onDidReceiveMessage",
			);
		},
	};
}

/** Wave 11 editor-inset reverse notification routes. */
const Wave11InsetNotificationRoutes: Record<string, ReverseRoute> = {
	"ExtHostEditorInsets$onDidReceiveMessage": Wave11InsetMessageRoute(),

	$onDidReceiveMessage: Wave11OnDidReceiveMessageRoute(),

	"editorInsets.onDidReceiveMessage": Wave11InsetMessageRoute(),

	"ExtHostEditorInsets$onDidDispose": Wave11InsetDisposeRoute(),

	$onDidDispose: Wave11InsetDisposeRoute(),

	"editorInsets.onDidDispose": Wave11InsetDisposeRoute(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,
	Wave11InsetNotificationRoutes,
);

// ===== End Wave 11: editor-inset reverse callbacks =====

// ===== Wave 11: extension test-runner methods ($extensionTestsExecute / $test_*) (append-only) =====
//
// Adds the request routes for the extension-host test-runner methods the
// compiled `mainThreadExtensionService.js` reaches through its
// `ExtensionHostProxy` wrapper (`this._actual.$<method>`). Verified against
// the compiled `extHostExtensionService.js`:
//   - `$extensionTestsExecute(): Promise<number>` ->
//     `ExtHostExtensionService.$extensionTestsExecute()` (runs the configured
//     extension test runner and resolves with its failure count).
//   - `$test_latency(n: number): Promise<number>` -> `$test_latency(n)`.
//   - `$test_up(b: VSBuffer): Promise<number>` -> `$test_up(VSBuffer(bytes))`;
//     the wire payload is a base64 string, byte array or buffer record and the
//     reply is the byte length.
//   - `$test_down(size: number): Promise<VSBuffer>` -> `$test_down(size)`;
//     the reply is encoded as `{ buffer: "<base64>" }` like other binary
//     reverse replies.
//
// The other `_actual.$*` calls in `mainThreadExtensionService.js`
// (`$resolveAuthority`, `$getCanonicalURI`, `$startExtensionHost`,
// `$setRemoteEnvironment`) stay workbench-only: Mountain has no sender for
// them, Cocoon's `Drive` starts the extension host itself, and the browser
// ext host has no `$setRemoteEnvironment` method (it exists only in the
// node/worker ext-host builds). `$updateRemoteConnectionData` is a workbench
// callback already allowlisted in `ReverseAudit.test.ts`.
//
// Limits: the routes are request/response only; they do not start or stop a
// test run. `$extensionTestsExecute` rejects when the ext host has no
// `extensionDevelopmentLocationURI` / `extensionTestsLocationURI` in its init
// data or when the test runner module has no `run` function, exactly as the
// compiled ext host does. `$test_up` requires a decodable base64/byte payload
// and throws `Cocoon:Reverse:MissingContent:$test_up` otherwise.

/** Reads the scalar argument of a Wave 11 test-runner payload. */
function Wave11TestRunnerScalarOf(Payload: any, Key: string): number {
	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw = Payload[0];
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload[Key] ?? Payload.n ?? Payload.size ?? Payload.value ?? 0;
	}

	const Value = typeof Raw === "number" ? Raw : Number(Raw);

	if (!Number.isFinite(Value)) return 0;

	return Math.max(0, Math.floor(Value));
}

/** Reads the buffer argument of a `$test_up` payload. */
function Wave11TestRunnerBufferOf(Payload: any): any {
	if (Array.isArray(Payload)) {
		return Payload[0];
	}

	if (Payload && typeof Payload === "object") {
		return (
			Payload.b ??
			Payload.buffer ??
			Payload.data ??
			Payload.bytes ??
			Payload.value ??
			Payload
		);
	}

	return Payload;
}

const Wave11TestRunnerRequestRoutes: Record<string, ReverseRoute> = {
	"$extensionTestsExecute": {
		Kind: "Request",

		Proxy: "$extensionTestsExecute",

		Run: async (_Payload: any, State: ReverseState) =>
			ProxyOf(State, "ExtHostExtensionService").$extensionTestsExecute(),

		Shape: "ExtHostExtensionService",
	},

	"$test_latency": {
		Kind: "Request",

		Proxy: "$test_latency",

		Run: async (Payload: any, State: ReverseState) =>
			ProxyOf(State, "ExtHostExtensionService").$test_latency(
				Wave11TestRunnerScalarOf(Payload, "n"),
			),

		Shape: "ExtHostExtensionService",
	},

	"$test_up": {
		Kind: "Request",

		Proxy: "$test_up",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Wave11TestRunnerBufferOf(Payload);

			const Bytes =
				Raw instanceof Uint8Array
					? Raw
					: DecodeBase64Bytes(Raw, "$test_up");

			const Packed = await WrapVSBuffer(Bytes);

			return ProxyOf(State, "ExtHostExtensionService").$test_up(Packed);
		},

		Shape: "ExtHostExtensionService",
	},

	"$test_down": {
		Kind: "Request",

		Proxy: "$test_down",

		Run: async (Payload: any, State: ReverseState) =>
			EncodeBufferReply(
				await ProxyOf(State, "ExtHostExtensionService").$test_down(
					Wave11TestRunnerScalarOf(Payload, "size"),
				),
			),

		Shape: "ExtHostExtensionService",
	},
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave11TestRunnerRequestRoutes,
);

// ===== End Wave 11: extension test-runner methods ($extensionTestsExecute / $test_*) =====

// ===== Wave 11: tabGroups onDidChangeTabs / precise onDidChangeTabGroups (task-114) =====
//
// ## Contract
//
// - Bare aliases registered by `BuildEditorFlowRoutes()` in
//   `Protocol/EditorFlow.ts` (and therefore present in `ReverseNotifications`):
//   `$acceptEditorTabModel`, `$acceptTabGroupUpdate` and
//   `$acceptTabOperation` dispatch to the same `ExtHostEditorTabs` handlers as
//   `ExtHostEditorTabs$acceptEditorTabModel` / `$acceptTabGroupUpdate` /
//   `$acceptTabOperation`; `$acceptTabsChanged` remains the legacy full-model
//   alias. No new route keys are added to Reverse.ts.
// - Mountain `sky:editor:tabsChanged`
//   (`IPC/WindServiceHandlers/DispatchMatch.rs`) normalizes Sky's snapshot and
//   diffs it against `Feature.MainThread.Editors`: tab changes send
//   `$acceptTabOperation` (`kind` 0 open, 1 close, 2 update, 3 move; vanilla
//   `TabModelOperationKind`) with the full `tabDto` (`id`, `label`, `uri`,
//   `isActive`, `isDirty`, `isPinned`, `isPreview`; Cocoon maps `uri` to
//   `TabInputKind.TextInput`), group `isActive`/`viewColumn` changes send
//   `$acceptTabGroupUpdate` for the changed group only, and a group-set/order
//   change (or the first snapshot) sends the full `$acceptTabsChanged` resync.
//   ext-host `onDidChangeTabs` fires from `$acceptTabOperation`;
//   `onDidChangeTabGroups` now names only the group that changed for
//   tab/active/viewColumn updates.
// - State machine: TabOpened -> Active -> Moved/Closed -> Notified. Tab ids are
//   stable (`<groupId>~<editorId>-<typeId>-<resource>`) across moves and
//   updates and are shared with `MainThreadEditors` `closeTab`/`moveTab`.
// - The compiled `extHostEditorTabs.js` still marks every pre-existing group
//   as `changed` on a full `$acceptEditorTabModel` resync (vanilla behavior);
//   precision comes from Mountain emitting granular updates for all
//   non-structural changes.
//
// ## Limits
//
// - Sky's snapshot has no non-text `TabInputKind`/diff/merge/notebook/webview
//   input fields, so non-resource tabs reach ext-host as `UnknownInput` and
//   resource tabs as `TextInput`.
// - `onDidChangeTabGroups` still reports every surviving group as `changed`
//   when a group is added/removed/reordered (the only full resync path).
// - Extension-initiated `tabGroups.close` (`MainThreadEditors` `closeTab`)
//   removes the tab from the mirror and ext-host model but does not close the
//   workbench tab; the next Sky snapshot re-opens it.
// - Empty snapshots are recorded in `EditorFlow.TabGroups` but not forwarded
//   (vanilla `$acceptEditorTabModel` asserts an active group).

// ===== End Wave 11: tabGroups onDidChangeTabs / precise onDidChangeTabGroups =====

// ===== Wave 11: P2 misc stale limits and verification notes (task-118) =====
//
// ## Contract (stale wave-8 limits corrected)
//
// - `$provideCanonicalUri`: superseded by Wave 12 below — Mountain's
//   `WorkspaceProvider.ProvideCanonicalUri` now sends the reverse request from
//   `IsResourceTrusted` for non-`file` schemes with a registered provider.
// - `$handleTextSearchResult`: Mountain's `search:findInFiles`/`SearchProvider`
//   returns one result to Sky; Mountain has no streaming `$startTextSearch`
//   request/response session that would feed per-result `requestId` replies to
//   the ext host. The workbench's own `MainThreadWorkspace` calls the callback
//   over the renderer/ext-host RPC when its text-search stream is used; no new
//   Mountain sender is added.
// - `$provideShare`: `WindowProvider.RegisterShareProvider`/`GetShareProviders`
//   store and list providers, but Mountain has no share channel or Sky UI flow
//   that calls `$provideShare`; the workbench's own `MainThreadShare` calls the
//   callback over the renderer/ext-host RPC. The route is ready for a Mountain
//   share flow that does not exist.
// - Task callbacks (`$resolveTask`, `$resolveVariables`, `$findExecutable`,
//   `$jsonTasksSupported`): the execute-task route resolves provider tasks
//   through `ExtHostTask.$resolveTask` itself; Mountain's local task resolver
//   does not call the ext-host variable/executable helpers. The workbench's own
//   `MainThreadTask` calls them over the renderer/ext-host RPC; no new Mountain
//   sender is added.
// - Profile content and custom-editor navigation: `SendReadProfile`/
//   `SendSaveProfile` and `CustomEditorProvider` navigation/reveal helpers send
//   the matching ext-host requests, but no workbench/Sky caller invokes them;
//   the `MainThreadServices` and `CustomEditorProvider` headers now document
//   this limit. The routes remain ready.
// - Browser tabs/CDP: state-only. `startCDPSession`/`sendCDPMessage` record the
//   session and outgoing message; no browser backend produces
//   `$onCDPSessionMessage`, and `openBrowserTab`/`closeBrowserTab` do not create
//   a real browser view or debugger target. Only `$onCDPSessionClosed` is sent.
// - MCP: Mountain stores collections/servers/state/messages/logs and mirrors
//   definitions to the ext host, but does not connect or transport MCP servers;
//   the `$startMcp`/`$stopMcp`/`$sendMessage`/`$resolveMcpLaunch`/... routes in
//   this file remain the transport boundary, while the workbench's own
//   `MainThreadMcp` calls those ext-host callbacks over the renderer/ext-host
//   RPC.
// - `computeDocumentDiff`: Mountain now answers the full
//   `IDocumentDiffResultDto` (`identical`, `quitEarly`, `changes`, `moves`)
//   with multi-hunk LCS line changes and per-line UTF-16 inner changes, and
//   falls back to one coarse prefix/suffix change with `quitEarly: true` when
//   the bounded table or `maxComputationTimeMs` is exceeded; `computeMoves`/
//   `moves` remain empty (documented limit).
// - `AutoReplyRule::UseCustomAnswer`: `Terminals.rs`, `TerminalRouter.rs` and
//   `TerminalProvider.rs` now consult it (a custom rule wins over a default
//   rule for the same match; only custom rules are sent when any custom rule
//   matches); `localPty:installAutoReply` accepts both the object payload and
//   the upstream positional `[match, reply, useCustomAnswer?]` shape.
// - Dead `EchoActionServer`/`ExtensionHostRegistry`/`ExtensionRouter` modules
//   were removed; `ResolveMethodPriority` remains for
//   `Lower::Protocol::Priority`.
// - Gallery manifest asset requests: Mountain's `extensionGallery:*` family now
//   serves `getReadme`/`getChangelog`/`getAsset`/`getAssetUri` over the product
//   `resourceUrlTemplate` (or the Open VSX file endpoint), answers
//   `reportStatistic` as a no-op and refuses `getStatistics` explicitly; the
//   Rest gallery substitute still fetches readme/changelog directly and its
//   contract header is aligned.
// - Cocoon browser worker variant: still a documented limit. `WebWorker`
//   hosting runs the Node `extensionHostProcess.js` in a `worker_threads`
//   worker over MessagePort; the browser DOM `extensionHostWorker.js` variant
//   is not wired and no browser Worker bundle is produced.
// - Water/Wind verification debt: wave 11 made static source edits only; no
//   `Element/Water/Target/` ledger, Wind `Target/` bundle, build or test run was
//   produced, so the checked-in receipts remain historical until regenerated.
//
// ## Limits
//
// - This section adds no route keys; it corrects the stale wave-8 comments
//   above and records what remains unimplemented.

// ===== End Wave 11: P2 misc stale limits and verification notes (task-118) =====

// ===== Wave 12: canonical-URI and edit-session-identity provider senders (task-122) =====
//
// Contract (compiled `extHostWorkspace.js` shapes verified):
// - `$provideCanonicalUri` (alias `ExtHostWorkspace$provideCanonicalUri`) ->
//   `ExtHostWorkspace.$provideCanonicalUri(uri, targetScheme, token)`, where
//   the ext host revives `uri` and calls the provider registered for
//   `uri.scheme`; replies with `UriComponents | undefined`.
// - `ExtHostWorkspace$getEditSessionIdentifier` ->
//   `ExtHostWorkspace.$getEditSessionIdentifier(workspaceFolder, token)`;
//   replies with the identity string or `undefined`.
// - `ExtHostWorkspace$provideEditSessionIdentityMatch` ->
//   `ExtHostWorkspace.$provideEditSessionIdentityMatch(workspaceFolder,
//   identity1, identity2, token)`; replies with `EditSessionIdentityMatch`
//   (`100` Complete, `50` Partial, `0` None) or `undefined`.
// - `ExtHostWorkspace$onWillCreateEditSessionIdentity` ->
//   `ExtHostWorkspace.$onWillCreateEditSessionIdentity(workspaceFolder, token,
//   timeout)`; replies `void`.
// - Mountain senders: `WorkspaceProvider.ProvideCanonicalUri` (invoked by
//   `IsResourceTrusted` for non-`file` schemes with a registered provider),
//   and `AnnounceWorkspaceFolderIdentity` (invoked on folder additions from
//   Track `$updateWorkspaceFolders`, `Workspace::Provider::Trait::
//   UpdateWorkspaceFolders` and Cocoon `update_work_space_folders`) which
//   sends `$onWillCreateEditSessionIdentity`, then `$getEditSessionIdentifier`,
//   then `$provideEditSessionIdentityMatch` for each different known identity.
// - Registration: the four `MainThreadWorkspaceShape` register/unregister
//   arms store/remove `Feature.MainThread.Services.CanonicalUriProviders` /
//   `EditSessionIdentityProviders` entries (`{ handle, scheme, sidecar,
//   state: "registered" }`), removing by handle on unregister.
// - State machine per provider entry:
//   `registered -> requested -> replied` (canonical URI / identity /
//   will-create) or `matched` (identity match), with `failed` on a transport
//   error; `lastRequest`, `canonicalUri`, `lastIdentity`, `identities`,
//   `lastMatch`, `lastWillCreate` and `lastError` record the transition data.
//
// ## Limits
//
// - No new reverse route keys are added here; the routes above already exist
//   (Wave 6 callbacks and Wave 8 P2).
// - `$provideEditSessionIdentityMatch` is only driven against identities
//   already recorded for other folders of the same scheme (Land has no edit
//   session store/resume flow yet); `$getEditSessionIdentifier` is not a
//   separate public API entry point.
// - Canonical-URI resolution is best-effort and workspace trust remains
//   workspace-level, so the resolved URI does not change the trust answer.
// - `AnnounceWorkspaceFolderIdentity` runs sequentially for added folders and
//   awaits each reverse round trip; a missing provider or failed request
//   leaves the folder update successful.

// ===== End Wave 12: canonical-URI and edit-session-identity provider senders (task-122) =====

// ===== Wave 13: P2 stale-limit verification and tree icon preservation (task-133, append-only) =====
//
// Comment-only status note; no route keys are added or renamed here.
//
// ## Contract (stale limits verified against current source)
//
// - `$provideCanonicalUri`: has a Mountain sender in wave 12
//   (`WorkspaceProvider.ProvideCanonicalUri`, invoked by `IsResourceTrusted`
//   for non-`file` schemes with a registered provider); the wave-8
//   "no sender" limit is stale.
// - `$onMissingCsp`: has a Mountain sender (`WebviewProvider::
//   SetWebviewHTMLImpl` HTML scan for a `content-security-policy` token);
//   the scan is a case-insensitive substring check, not an HTML parser.
// - `$onDidChangeActiveNativeWindowHandle`: has a Mountain sender
//   (`Binary/Main/AppLifecycle/Close.rs` on `WindowEvent::Focused` with the
//   base64 Windows `HWND` or `null` on blur/non-Windows); no startup send.
// - `$acceptWorkspaceFolderLocations`: has a Mountain sender (the
//   `getWorkspaceFolderLocations` Track effect and folder updates send one
//   `{ folder, locations }` row per folder with the folder URI as its only
//   location).
// - Task problem matchers: local tasks declaring a non-empty
//   `problemMatchers` list send `$onDidStartTaskProblemMatchers` /
//   `$onDidEndTaskProblemMatchers`; `hasErrors` is the exit code, not an
//   output scan.
// - `$onWillShutdown`: has a Mountain sender (`Entry::Run` sends
//   `ExtHostPower$onWillShutdown` before graceful shutdown).
// - `$shellEnvChange` `isTrusted`: the wave-4 bullet saying Sky always sends
//   `false` was stale; Sky now derives `isTrusted` from the per-terminal
//   `shellIntegrationNonce` (`VSCODE_NONCE`), true only on a matching nonce.
// - `$handleTextSearchResult`, `$provideShare`, `$resolveTask`,
//   `$resolveVariables`, `$findExecutable`, `$jsonTasksSupported` and
//   `$onDidChangeSpeedLimit` still have no direct Mountain sender (documented
//   in their owning modules; `NotifySpeedLimit` is an exposed sender with no
//   caller yet).
// - Cocoon browser worker variant: still a documented limit. `WebWorker`
//   hosting runs the Node `extensionHostProcess.js` in a `worker_threads`
//   worker over MessagePort; the browser DOM `extensionHostWorker.js` variant
//   is not wired and no browser Worker bundle is produced (`Port.ts`,
//   `Worker.ts`, `Hosting.ts`, `Variants.ts`).
//
// ## Tree item icon pair
//
// - `TreeItemOf` (the shared adapter used by `$provideTreeChildren`,
//   `$getChildren`, `ExtHostTreeView$getChildren` and
//   `ExtHostTreeView$getTreeItem`) now preserves a vanilla `{ light, dark }`
//   icon pair: `icon` carries the light half (or a ThemeIcon id / single URI)
//   and `iconDark` carries the dark half when present, so Sky's `ToTreeItem`
//   can emit the workbench `{ light, dark }` icon pair. This adds a wire field
//   only; no route keys or method signatures change.
//
// ## Limits
//
// - This section adds no route keys; it records the verified current state
//   and the new `iconDark` tree-item field. Everything else remains as
//   documented in the owning modules.

// ===== End Wave 13: P2 stale-limit verification and tree icon preservation (task-133) =====

// ===== Wave 13: notebook document-change buffer revival and editor-properties forwarding (task-132, append-only) =====
//
// ## Contract
//
// - `ExtHostNotebookDocuments$acceptModelChanged` (notification) is overridden
//   here (append-only `Object.assign`, later assignment wins) so notebook
//   document changes carrying outputs round-trip real buffers: raw events of
//   kind 8 (`Output`, `outputs[].items[]`) and kind 9 (`OutputItem`,
//   `outputItems[]`) are normalized so each item's `valueBytes`/`value`
//   becomes a real Rest `VSBuffer` (via the existing
//   `Wave7NormalizeNotebookItem` helper), then the event value is wrapped in
//   `SerializableObjectWithBuffers` and passed to
//   `ExtHostNotebookDocuments.$acceptModelChanged(uri, wrapped, isDirty,
//   newMetadata)`. Sky's `InstallNotebooks` sends `[uri, { value: { rawEvents,
//   versionId } }, dirty, metadata]` through `cocoon:notify`; Mountain's
//   `updateExecution` emits the same kind 8/9 raw events on
//   `sky://notebook/document-changed`.
// - Editor properties need no new route: the existing
//   `ExtHostNotebookEditors$acceptEditorPropertiesChanged` route forwards
//   `[editorId, { selections: { selections }, visibleRanges: { ranges } }]`
//   to `ExtHostNotebookEditors.$acceptEditorPropertiesChanged`; Sky's
//   `InstallNotebooks` sends it through `cocoon:notify` for
//   `sky://notebook/editor-properties-changed` and for workbench
//   `INotebookEditor.onDidChangeSelection`/`onDidChangeVisibleRanges`
//   listeners. State machine: NotebookEditorOpened -> PropertiesChanged ->
//   Notified.
// - The unprefixed `$acceptModelChanged` and `ExtHostDocuments$acceptModelChanged`
//   keys stay owned by the text-document routes; only the prefixed notebook
//   name is overridden.
//
// ## Limits
//
// - Raw events of kinds other than 8/9 are forwarded untouched (they carry no
//   output buffers). Cell DTOs in `ModelChange` (`kind: 1`) splices are not
//   rebuilt here; Sky does not forward workbench model edits (see
//   `InstallNotebooks` Limits).
// - When the Rest `VSBuffer`/`SerializableObjectWithBuffers` classes cannot be
//   loaded, output items keep plain `valueBytes` records and the event uses a
//   plain `{ value }` envelope (same degradation as Wave 7).

/** Revives output-item buffers in kind 8/9 notebook raw change events. */
async function Wave13NormalizeNotebookChangeEvents(
	RawEvents: any,
): Promise<any[]> {
	if (!Array.isArray(RawEvents)) return [];

	const Out: any[] = [];

	for (const Event of RawEvents) {
		if (!Event || typeof Event !== "object") {
			Out.push(Event);

			continue;
		}

		const Copy: Record<string, any> = { ...Event };

		if (Copy.kind === 8 && Array.isArray(Copy.outputs)) {
			const Outputs: any[] = [];

			for (const Output of Copy.outputs) {
				if (!Output || typeof Output !== "object") {
					Outputs.push(Output);

					continue;
				}

				const OutputCopy: Record<string, any> = { ...Output };

				if (Array.isArray(OutputCopy.items)) {
					const Items: any[] = [];

					for (const Item of OutputCopy.items) {
						Items.push(await Wave7NormalizeNotebookItem(Item));
					}

					OutputCopy.items = Items;
				}

				Outputs.push(OutputCopy);
			}

			Copy.outputs = Outputs;
		} else if (Copy.kind === 9 && Array.isArray(Copy.outputItems)) {
			const Items: any[] = [];

			for (const Item of Copy.outputItems) {
				Items.push(await Wave7NormalizeNotebookItem(Item));
			}

			Copy.outputItems = Items;
		}

		Out.push(Copy);
	}

	return Out;
}

/** Buffer-reviving override for `ExtHostNotebookDocuments$acceptModelChanged`. */
const Wave13NotebookDocumentChangeRoute: ReverseRoute = {
	Kind: "Notification",

	Proxy: "$acceptModelChanged",

	Shape: "ExtHostNotebookDocuments",

	Run: async (Payload: any, State: ReverseState) => {
		const UriRaw = Wave5ArgumentOf(Payload, 0, "uri");

		const EventRaw = Wave5ArgumentOf(Payload, 1, "event") ?? {};

		const EventValue =
			EventRaw && typeof EventRaw === "object" && "value" in EventRaw
				? EventRaw.value
				: EventRaw;

		const Source =
			EventValue && typeof EventValue === "object" ? EventValue : {};

		const RawEvents = await Wave13NormalizeNotebookChangeEvents(
			Source.rawEvents,
		);

		const VersionId =
			typeof Source.versionId === "number" ? Source.versionId : 0;

		const Wrapped = await Wave7WrapSerializable({
			rawEvents: RawEvents,
			versionId: VersionId,
		});

		const IsDirty = Wave5ArgumentOf(Payload, 2, "isDirty") ?? false;

		const NewMetadata = Wave5ArgumentOf(Payload, 3, "newMetadata");

		const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

		Documents.$acceptModelChanged(
			NormalizeUri(UriRaw),
			Wrapped,
			IsDirty,
			NewMetadata,
		);

		return undefined;
	},
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		"ExtHostNotebookDocuments$acceptModelChanged":
			Wave13NotebookDocumentChangeRoute,
	},
);

// ===== End Wave 13: notebook document-change buffer revival and editor-properties forwarding (task-132, append-only) =====

// ===== Wave 13: extension-initiated tab/group close reaches the workbench (task-129, append-only) =====
//
// Contract (no new route keys; appended to correct the stale Wave 11 limit):
// - The ext-host `vscode.window.tabGroups.close(tab | tabGroup)` path is
//   unchanged in Cocoon: `extHostEditorTabs.js` calls
//   `MainThreadEditorTabsShape.$closeTab(tabIds, preserveFocus)` /
//   `$closeGroup(groupIds, preserveFocus)`, `Relay.RelayMethod` strips the
//   `$` to Mountain's `closeTab`/`closeGroup`, and `RelayParameters` keeps the
//   positional `[ids, preserveFocus]` array.
// - Mountain's `MainThreadEditors` `closeTab`/`closeGroup` still update the
//   mirror and send `$acceptTabOperation` closes to Cocoon, and now also emit
//   `sky://editor/tab-close` / `sky://editor/tab-group-close`; Sky's
//   `InstallEditorOperations` resolves the tabs/groups against
//   `__CEL_SERVICES__.EditorGroups` and closes them through
//   `IEditorGroupsService` (`group.closeEditors` / `group.closeAllEditors`,
//   then `removeGroup` for emptied groups).
// - The authoritative `sky:editor:tabsChanged` snapshot still drives
//   `$acceptTabOperation` / `$acceptTabGroupUpdate` / `$acceptTabsChanged`
//   exactly as in Wave 11; a successful close agrees with the already-updated
//   mirror (no duplicate close operation), while a workbench veto or missing
//   Sky service re-opens the tab/group on the next snapshot.
// - The Wave 11 bullet above saying Sky's snapshot carries no non-text
//   `TabInputKind` (and that Cocoon infers `TextInput` from `uri`) is also
//   stale: Sky now sends a per-tab `input` descriptor (`AnyInputDto`), Mountain
//   preserves it on `TabSnapshot` and forwards it in every `tabDto`, and
//   Cocoon's `EditorFlow` maps it to the matching `TabInputKind` (text/unknown
//   inference remains only for legacy snapshots without `input`). The legacy
//   `TabGroupsOf` helper still forces kind 1/0, but the
//   `$acceptTabsChanged`/`$acceptTabOperation` routes go through `EditorFlow`.
//
// ## Limits
//
// - The close effect answers the ext host before Sky finishes closing, so the
//   `tabGroups.close()` boolean reflects the mirror update, not a dirty-editor
//   veto; a veto shows up as a re-open on the next snapshot.
// - The stale Wave 11 bullet above ("Extension-initiated tabGroups.close ...
//   does not close the workbench tab") is superseded by this section; it is
//   left in place because this file is append-only for concurrent agents.

// ===== End Wave 13: extension-initiated tab/group close reaches the workbench (task-129, append-only) =====

// ===== Wave 15: notebook ModelChange cell-output buffer revival (task-146, append-only) =====
//
// ## Contract
//
// - `ExtHostNotebookDocuments$acceptModelChanged` is overridden again here
//   (append-only `Object.assign`, later assignment wins over the Wave 13
//   route) so raw events of kind 1 (`ModelChange`) whose inserted cells carry
//   `outputs[].items[]` also have every item's `valueBytes` revived into a
//   real Rest `VSBuffer` before the ext host's
//   `extHostTypeConverters.NotebookCellOutputItem.to` reads
//   `item.valueBytes.buffer`. Kinds 8/9 still go through
//   `Wave13NormalizeNotebookChangeEvents`; the event value is wrapped in
//   `SerializableObjectWithBuffers` exactly like Wave 13, and the trailing
//   `newMetadata` argument is passed through unchanged.
// - Sky's `InstallNotebooks` workbench-model listeners send `[uri, { value:
//   { rawEvents, versionId } }, dirty, metadata?]` through `cocoon:notify`
//   for kinds 1, 2, 5, 7, 10, 12 and 13, with kind 11 mapped to the
//   `newMetadata` argument; kinds 8/9 remain Mountain's
//   `sky://notebook/document-changed` projection.
// - The unprefixed `$acceptModelChanged` and `ExtHostDocuments$acceptModelChanged`
//   keys stay owned by the text-document routes; only the prefixed notebook
//   name is overridden.
//
// ## Limits
//
// - Only kind 1 cell outputs and kind 8/9 output items are revived; every
//   other raw event passes through unchanged.
// - When the Rest `VSBuffer`/`SerializableObjectWithBuffers` classes cannot be
//   loaded, output items keep plain `valueBytes` records and the event uses a
//   plain `{ value }` envelope (same degradation as Wave 7/13).

/**
 * Revives kind 1 `ModelChange` cell-output items in addition to the Wave 13
 * kind 8/9 normalization.
 */
async function Wave15NormalizeNotebookChangeEvents(
	RawEvents: any,
): Promise<any[]> {
	const Base = await Wave13NormalizeNotebookChangeEvents(RawEvents);

	if (!Array.isArray(Base)) return [];

	const Out: any[] = [];

	for (const Event of Base) {
		if (
			!Event ||
			typeof Event !== "object" ||
			Event.kind !== 1 ||
			!Array.isArray(Event.changes)
		) {
			Out.push(Event);

			continue;
		}

		const Changes: any[] = [];

		for (const Change of Event.changes) {
			if (!Array.isArray(Change)) {
				Changes.push(Change);

				continue;
			}

			const Cells = Array.isArray(Change[2]) ? Change[2] : [];

			const NormalizedCells: any[] = [];

			for (const Cell of Cells) {
				if (
					!Cell ||
					typeof Cell !== "object" ||
					!Array.isArray(Cell.outputs)
				) {
					NormalizedCells.push(Cell);

					continue;
				}

				const Outputs: any[] = [];

				for (const Output of Cell.outputs) {
					if (
						!Output ||
						typeof Output !== "object" ||
						!Array.isArray(Output.items)
					) {
						Outputs.push(Output);

						continue;
					}

					const Items: any[] = [];

					for (const Item of Output.items) {
						Items.push(await Wave7NormalizeNotebookItem(Item));
					}

					Outputs.push({ ...Output, items: Items });
				}

				NormalizedCells.push({ ...Cell, outputs: Outputs });
			}

			Changes.push([Change[0], Change[1], NormalizedCells]);
		}

		Out.push({ ...Event, changes: Changes });
	}

	return Out;
}

/** Buffer-reviving override for `ExtHostNotebookDocuments$acceptModelChanged`. */
const Wave15NotebookDocumentChangeRoute: ReverseRoute = {
	Kind: "Notification",

	Proxy: "$acceptModelChanged",

	Shape: "ExtHostNotebookDocuments",

	Run: async (Payload: any, State: ReverseState) => {
		const UriRaw = Wave5ArgumentOf(Payload, 0, "uri");

		const EventRaw = Wave5ArgumentOf(Payload, 1, "event") ?? {};

		const EventValue =
			EventRaw && typeof EventRaw === "object" && "value" in EventRaw
				? EventRaw.value
				: EventRaw;

		const Source =
			EventValue && typeof EventValue === "object" ? EventValue : {};

		const RawEvents = await Wave15NormalizeNotebookChangeEvents(
			Source.rawEvents,
		);

		const VersionId =
			typeof Source.versionId === "number" ? Source.versionId : 0;

		const Wrapped = await Wave7WrapSerializable({
			rawEvents: RawEvents,
			versionId: VersionId,
		});

		const IsDirty = Wave5ArgumentOf(Payload, 2, "isDirty") ?? false;

		const NewMetadata = Wave5ArgumentOf(Payload, 3, "newMetadata");

		const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

		Documents.$acceptModelChanged(
			NormalizeUri(UriRaw),
			Wrapped,
			IsDirty,
			NewMetadata,
		);

		return undefined;
	},
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		"ExtHostNotebookDocuments$acceptModelChanged":
			Wave15NotebookDocumentChangeRoute,
	},
);

// ===== End Wave 15: notebook ModelChange cell-output buffer revival (task-146, append-only) =====

// ===== Wave 16: semantic-token previousResultId coercion (task-156, append-only) =====
//
// ## Contract
//
// - `$provideDocumentSemanticTokens(handle, resource, previousResultId, token)`:
//   the compiled extHost `ExtHostLanguageFeatures.$provideDocumentSemanticTokens`
//   forwards `previousResultId` to `DocumentSemanticTokensAdapter`, whose
//   `_previousResults` map is keyed by the numeric DTO id (`_nextResultId`,
//   starting at 1; `0` means no previous result). Mountain threads Sky's
//   previousResultId as a string (the extHost adapter id digits, or a
//   handle-scoped `"<handle>:<id>"` result id); this route coerces it to that
//   non-negative integer so a valid incremental request is not dropped to 0.
//   A missing, empty, negative or non-numeric value becomes 0.
// - `$provideDocumentRangeSemanticTokens(handle, resource, range, token)`:
//   the compiled extHost range method takes no previousResultId argument and
//   always answers result id 0; the route is re-stated here only so both
//   semantic-token routes share the same decoded reply shape.
// - MUST NOT change the result id type in the reply: `DecodeSemanticTokens`
//   returns the numeric DTO `id`, and Sky scopes it as a string for Monaco.

/**
 * Coerces a threaded previous result id (string, number or DTO object) to the
 * non-negative integer the compiled extHost semantic-token adapter expects.
 */
function Wave16SemanticTokenPreviousResultOf(Value: any): number {
	const DigitsOf = (Raw: any): string | null => {
		if (
			typeof Raw === "number" &&
			Number.isInteger(Raw) &&
			Raw >= 0
		) {
			return String(Raw);
		}

		if (typeof Raw === "string") {
			const Trimmed = Raw.trim();

			if (/^\d+$/.test(Trimmed)) return Trimmed;

			// Sky's full-token result id is handle-scoped; accept the raw
			// adapter id suffix if a scoped id reaches this boundary.
			const Scoped = /^\d+:(\d+)$/.exec(Trimmed);

			if (Scoped) return Scoped[1]!;
		}

		return null;
	};

	if (Value && typeof Value === "object" && !Array.isArray(Value)) {
		for (const Key of ["previousResultId", "resultId", "id"]) {
			const Digits = DigitsOf(Value[Key]);

			if (Digits !== null) return Number(Digits);
		}

		return 0;
	}

	const Digits = DigitsOf(Value);

	return Digits === null ? 0 : Number(Digits);
}

/** Semantic-token reverse routes with the corrected previousResultId coercion. */
const Wave16SemanticTokenRoutes: Record<string, ReverseRoute> = {
	$provideDocumentSemanticTokens: {
		Kind: "Request",

		Proxy: "$provideDocumentSemanticTokens",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(
				Payload,

				"$provideDocumentSemanticTokens",
			);

			const [Handle, Resource] = LanguagePair(
				Args,

				"$provideDocumentSemanticTokens",
			);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			const Result = await Target.$provideDocumentSemanticTokens(
				Handle,

				Resource,

				Wave16SemanticTokenPreviousResultOf(Args[2]),

				CancellationTokenStub,
			);

			return DecodeSemanticTokens(Result);
		},

		Shape: "ExtHostLanguageFeatures",
	},

	$provideDocumentRangeSemanticTokens: {
		Kind: "Request",

		Proxy: "$provideDocumentRangeSemanticTokens",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(
				Payload,

				"$provideDocumentRangeSemanticTokens",
			);

			const [Handle, Resource] = LanguagePair(
				Args,

				"$provideDocumentRangeSemanticTokens",
			);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			const Result = await Target.$provideDocumentRangeSemanticTokens(
				Handle,

				Resource,

				Args[2],

				CancellationTokenStub,
			);

			return DecodeSemanticTokens(Result);
		},

		Shape: "ExtHostLanguageFeatures",
	},
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,
	Wave16SemanticTokenRoutes,
);

// ===== End Wave 16: semantic-token previousResultId coercion (task-156, append-only) =====

// ===== Wave 16: AI settings-search cancellation doc correction (task-158, append-only) =====
//
// The Wave 10 `ExtHostAiSettingsSearch$startSearch` Limits comment above
// (~24339-24347) says Mountain's fan-out does not link its `searchId` cancel
// dispatch to the in-flight `$startSearch` request. That is no longer true:
// Mountain's `StartAiSettingsSearch` now passes a per-search watch receiver to
// Vine's `SendRequest::Cancellable`, and a `{ cancel: true, searchId }`
// dispatch wakes it so Vine sends `CancelOperation` for the request id. The
// route's request-scoped `CancellationTokenStub` (final argument) therefore
// fires the ext-host provider token and cancels the in-flight `$startSearch`
// call; cancelling stops both further providers and the running provider.
//
// ===== End Wave 16: AI settings-search cancellation doc correction (task-158, append-only) =====
