/**
 * # Cocoon/Source/Protocol/Reverse.ts: Mountain/Sky reverse calls into the vanilla extension host.
 *
 * @module Protocol/Reverse
 *
 * ## Contract
 *
 * - `ReverseRegistry` / `CreateReverseRegistry`: runtime dispatch tables
 *   derived from the generated reverse-route descriptor rows (projected from
 *   the generated `ReverseRoutes` manifest and the generated `SurfaceDescriptor`
 *   lookups), the generated `ReverseAdapters` marshalling rows and the hand
 *   handler rows projected onto those descriptors. Descriptor rows own which
 *   keys, kinds and targets are dispatchable; each row binds its
 *   descriptor-bound handler, else its generated transparent adapter, else a
 *   typed disabled route recorded in `Unbound`; handler rows without a matching
 *   descriptor are recorded in `Undeclared` and stay non-dispatchable.
 *   Duplicate descriptors/handlers, hand keys without descriptors and target
 *   mismatches are recorded in `DuplicateDescriptors`, `DuplicateHandlers`,
 *   `MissingDescriptors` and `TargetMismatch`. `DispatchNotification` /
 *   `DispatchRequest` read the derived registry and keep the unmapped
 *   `Unimplemented` / `NotFound` errors.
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
 *     the URI is normalized with `NormalizeURI` so string, `{ external }` and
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
 *     `historyItemID` rejects with `Cocoon:Reverse:MissingHistoryItemID:<method>`.
 *   - `scm.provideArtifactGroups` (request) ->
 *     `ExtHostSCM.$provideArtifactGroups(handle, CancellationTokenStub)`.
 *   - `scm.provideArtifacts` (request) ->
 *     `ExtHostSCM.$provideArtifacts(handle, group, CancellationTokenStub)`.
 *   - `scm.validateInput` (request) ->
 *     `ExtHostSCM.$validateInput(handle, value, cursorPosition)`.
 *   - SCM workbench callbacks (appended at the end of this file):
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
 *     identifier's `resource` is passed through `NormalizeURI`).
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
 *     A URI that is a bare string or `{ uri }` is normalized with `NormalizeURI`.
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
 *     `{ edit, extensionNames }` participant result; see the will-file-operation section
 *     at the end of this file.
 *   - `$onDidReceiveMessage` -> `ExtHostWebviews.$onMessage(handle, JSON, buffers)` (same base64/VSBuffer forwarding as `webview.message`);
 *     `$acceptActiveColorTheme` -> `ExtHostTheming.$onColorThemeChange(type)`
 *     (kind 1/3/4 -> `light`/`hcDark`/`hcLight`, else `dark`).
 *   - Language lifecycle notifications -> `ExtHostLanguages`:
 *     `$acceptLanguageIds` (alias `ExtHostLanguages$acceptLanguageIds`) ->
 *     `$acceptLanguageIds(ids)` for `vscode.languages.getLanguages()` and
 *     `$acceptSyntaxHighlightingThemeChanged` (alias
 *     `ExtHostLanguages$acceptSyntaxHighlightingThemeChanged`) ->
 *     `$acceptSyntaxHighlightingThemeChanged()` for
 *     `onDidChangeSyntaxHighlighting`.
 *   - Secret-change notification -> `ExtHostSecretState`:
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
 *   - Extension pseudoterminal input/lifecycle -> the full workbench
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
 *     answer `Cocoon:Reverse:UnknownTerminalID:<method>` for never-opened or
 *     already-closed ids.
 *   - Task notifications (`ExtHostTaskService$onWillStartTask`,
 *     `ExtHostTaskService$onDidStartTask`, `$onDidStartTaskProcess`,
 *     `$onDidEndTaskProcess`, `$onDidEndTask`, plus the `ExtHostTask$*`
 *     aliases) -> `ExtHostTask` (`$onWillStartTask`, `$onDidStartTask`,
 *     `$onDidStartTaskProcess`, `$onDidEndTaskProcess`, `$OnDidEndTask` -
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
 *   - Editor/selection/active-editor/tab flow (`Protocol/EditorFlow.ts`)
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
 *   `gRPCError(InvalidArgument, "Cocoon:Reverse:InvalidJSON:<method>")`).
 * - Unknown methods throw `gRPCError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")`
 *   or `gRPCError(Unimplemented, "Cocoon:Reverse:UnmappedNotification:<method>")`.
 *   Known-method failures are wrapped as
 *   `gRPCError(Internal, "Cocoon:Reverse:Failed:<method>:<detail>")`.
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
 * - SCM callback routes (`$onInputBoxValueChange`,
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
 *   `debug:*`, `tasks:*`, `auth:*`; `auth:*` is served natively by Mountain
 *   through `Authentication::ContractAuthentication` by default and only reaches Cocoon
 *   unmapped under an explicit `TierAuth=Node` override).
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
 *   `Cocoon:Reverse:MissingURI:decorations.provide`, and if every probed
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
 *   now links its workbench token to the request: cancelling the token sends
 *   Mountain's `Cancel` envelope for the request's correlation id (through
 *   `RequestWithCorrelation`), abandoning the pending `cocoon:request` and
 *   settling the workbench call with the per-request fallback results. The
 *   ext-host run still ends through Mountain's 30 s reply-timeout cancellation
 *   because Mountain's `cocoon:request` handler does not bind the IPC cancel
 *   token to its in-flight gRPC call yet.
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
 * - `$onWillRunFileOperation` forwards text-edit participants only:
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
 *   The two-phase `$resolve*` requests (8), `$release*` notifications (13) and
 *   inline-completion lifecycle notifications (7) are attached from
 *   `LanguageFeatureResolveRoute` / `LanguageFeatureReleaseRoute` /
 *   `LanguageFeatureInlineRoute`; requests append `CancellationTokenStub` and
 *   notifications forward `[handle, ...rest]`. The three workbench callbacks
 *   (`ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind`,
 *   `$setWordDefinitions`, `$acceptInlineCompletionsUnificationState` and their
 *   bare aliases) live in the appended callback table.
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
 *   `MissingSessionID` when a session DTO has no id. Mountain's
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
 * - Editor flow: explicit-id vanilla routes raise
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
 *   They update the mirror's `LanguageID` / `IsDirty` / `IsReadonly`; the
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
 *   itself is driven by the ext host's `$onWillStartTask`/`$onDidStartTask`
 *   pair, and the reverse route does not await the task's completion. Sky's
 *   workbench task bridge reserves the same pair for `CustomExecutionAccepted`
 *   and passes the reserved `startId` as the fourth `$onDidStartTask` argument.
 *   The reverse flow has no OS pid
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
 *   `Cocoon:Reverse:UnknownTerminalID:<method>`. `$acceptTerminalProcessData`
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
 *   Under native RPC the stock renderer's `MainThreadTerminalService` is the
 *   single owner of terminal lifecycle announcements and sends
 *   `$acceptTerminalOpened(instanceId, extHostTerminalId, ...)`. Mountain's
 *   `TerminalProvider` injects `extHostTerminalId` from the ext host's
 *   `[extHostTerminalId, launchConfig]` payload
 *   (`Track::Effect::CreateEffectForRequest::Terminal`) and emits the fallback
 *   announcement only: the single ownership signal
 *   `Cocoon::NativeExtensionHostRPC::IsActive()` (set by the
 *   `cocoon:extensionHostMessage` relay when Wind installed the native
 *   extension-host port) suppresses Mountain's `$acceptTerminalOpened`,
 *   `$acceptTerminalClosed`, `$acceptTerminalProcessExit`,
 *   `$acceptTerminalProcessData`, extension-PTY `$acceptProcess*`/
 *   `$acceptTerminalDimensions` and shell-collection notifications so they are
 *   not duplicated; a `localPty:createProcess` follow-up for the same ext host
 *   terminal reuses the existing host id.
 * - `$acceptDefaultProfile` stores the last accepted default and automation
 *   profiles on the mirror and forwards them; ordering (profile before terminal
 *   creation) remains the sender's responsibility because the ext host has no
 *   event to replay an earlier terminal creation.
 * - Extension pseudoterminal input/resize/shutdown stay on Mountain's
 *   extension-terminal registry inside `TerminalProvider` (no native PTY is
 *   spawned): in the non-native fallback `localPty:input`/`localPty:resize`/
 *   `localPty:dispose` reach `$acceptProcessInput`/`$acceptProcessResize` +
 *   `$acceptTerminalDimensions`/`$acceptProcessShutdown` + `$acceptTerminalClosed`
 *   + `$closeTerminal`; under the native extension-host RPC relay those
 *   Mountain-origin sends are suppressed and stock `MainThreadTerminalService`
 *   owns them. Native PTYs keep the native path. Under native RPC the stock
 *   `MainThreadTerminalService` forwards selection, title, shell-type,
 *   dimensions and input for every terminal instance; the Sky bridge's
 *   `onAnyInstanceSelectionChange`/instance-event relays, `localPty:setActive`
 *   relay and provider registration are non-native fallback only. In the
 *   fallback, selection is sent by the Sky bridge; title/shell-type by
 *   `TerminalRouter` (`localPty:updateProperty`) and the Sky bridge for
 *   custom-PTY instances. Fallback workbench instances using a
 *   `customPtyImplementation` get input/resize from the Sky bridge and output
 *   written directly to `instance.xterm.raw` (with a pre-ready output buffer);
 *   `localPty`-backed instances use the existing channel path. The Sky bridge
 *   also creates the workbench instance for an extension terminal announced on
 *   `sky://terminal/create` (`__CEL_SERVICES__.Terminal.createTerminal` with
 *   `extHostTerminalId` and a `customPtyImplementation` for extension PTYs).
 * - Additional terminal senders: the Sky bridge sends
 *   `$shellExecutionData` for data between OSC 633 `C` and `D`,
 *   `$shellEnvChange` from `EnvJson`/`EnvSingle*` sequences (Sky sets
 *   `isTrusted` from the per-terminal `shellIntegrationNonce` Mountain passes
 *   as `VSCODE_NONCE`: `true` only when the sequence nonce matches, otherwise
 *   `false`; the nonce is stripped from the env pairs),
 *   `$acceptProcessShutdown`, and
 *   `$acceptProcessRequestCwd`/`$acceptProcessRequestInitialCwd` from the
 *   custom-PTY child process. In the non-native fallback Mountain sends
 *   `$initEnvironmentVariableCollections` from its `TerminalEnvironmentCollection`
 *   snapshot before `$acceptDefaultProfile`, and
 *   `$setEnvironmentVariableCollection` mirrors ext-host collections into that
 *   registry (suppressed under the native relay). Under native RPC the stock
 *   `MainThreadTerminalService` sends `$provideLinks`, `$activateLink`,
 *   `$provideTerminalCompletions`, `$provideTerminalQuickFixes` and
 *   `$createContributedProfileTerminal` directly; the Sky bridge sends the same
 *   routes from its non-native fallback when the workbench services are
 *   exposed on `__CEL_SERVICES__`. `$acceptProcessAckDataEvent` is sent by the
 *   fallback custom-PTY child process and `$acceptProcessRequestLatency` has no
 *   workbench caller at all.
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
 * - The generated rows cover every hand route key (349 notifications, 345
 *   requests, 690 distinct keys after `Maintain Codegen Reverse`), and
 *   `ReverseAudit` keeps 15 files / 71 methods in `WorkbenchOnlyFileMethods`.
 *   `url:openExternal` stays the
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
 *
 * The implementation lives in `Protocol/Reverse/`; this module is the
 * compatibility barrel re-exporting the public interfaces, types, values and functions.
 */

import "./Reverse/Wiring/RegisterShowTextDocumentResolver.js";

export type { default as ReverseCancellationToken } from "./Reverse/Contract/Interface/ReverseCancellationToken.js";

export { default as CancellationTokenStub } from "./Reverse/Core/Value/CancellationTokenStub.js";

export type { default as ReverseState } from "./Reverse/Contract/Interface/ReverseState.js";

export type { default as ReverseRoute } from "./Reverse/Contract/Interface/ReverseRoute.js";

export { default as ParseParameters } from "./Reverse/Core/Dispatch/Function/ParseParameters.js";

export { default as ReverseNotifications } from "./Reverse/Route/Value/ReverseNotifications.js";

export { default as ReverseRequests } from "./Reverse/Route/Value/ReverseRequests.js";

export type { default as ReverseRegistryContract } from "./Reverse/Contract/Interface/ReverseRegistry.js";

export { default as CreateReverseRegistry } from "./Reverse/Core/Registry/Function/CreateReverseRegistry.js";

export { default as ReverseRegistry } from "./Reverse/Core/Registry/Value/ReverseRegistry.js";

export type { default as ReverseRouteDescriptor } from "./Reverse/Contract/Interface/ReverseRouteDescriptor.js";

export type { default as ReverseHandlerRow } from "./Reverse/Contract/Interface/ReverseHandlerRow.js";

export {
	ReverseRouteDescriptorErrors,
	ReverseRouteDescriptorID,
	ReverseRouteDescriptorRows,
} from "./Reverse/Core/Registry/Function/ReverseRouteDescriptors.js";

export {
	ReverseNotificationHandlers,
	ReverseRequestHandlers,
} from "./Reverse/Core/Registry/Value/ReverseHandlerRows.js";

export type { default as ReverseDispatcher } from "./Reverse/Contract/Interface/ReverseDispatcher.js";

export { default as DispatchRequest } from "./Reverse/Core/Dispatch/Function/DispatchRequest.js";

export { default as DispatchNotification } from "./Reverse/Core/Dispatch/Function/DispatchNotification.js";

export { default as CreateReverse } from "./Reverse/Core/Dispatch/Function/CreateReverse.js";

// ===== End semantic-token previousResultId coercion =====

// ===== AI settings-search cancellation doc correction (append-only) =====
//
// The `ExtHostAiSettingsSearch$startSearch` Limits comment above
// (~24339-24347) says Mountain's fan-out does not link its `searchId` cancel
// dispatch to the in-flight `$startSearch` request. That is no longer true:
// Mountain's `StartAISettingsSearch` now passes a per-search watch receiver to
// Vine's `SendRequest::Cancellable`, and a `{ cancel: true, searchId }`
// dispatch wakes it so Vine sends `CancelOperation` for the request id. The
// route's request-scoped `CancellationTokenStub` (final argument) therefore
// fires the ext-host provider token and cancels the in-flight `$startSearch`
// call; cancelling stops both further providers and the running provider.
//
// ===== End AI settings-search cancellation doc correction =====
