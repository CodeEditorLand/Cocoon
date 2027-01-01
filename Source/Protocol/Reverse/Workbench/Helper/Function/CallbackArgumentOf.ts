/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackArgumentOf.ts: CallbackArgumentOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackArgumentOf
 */

// ===== Power/comments/LF/auth/notebook trait callers (append-only) =====
//
// Comment-only status note for the routes above; no route definitions change.
// Earlier "no trait caller yet" notes in this file are superseded by these
// Mountain callers:
// - Auth: `Common::Authentication::ContractAuthentication` now exposes
//   `GetSessionsFromChallenges`, `CreateSessionFromChallenges`,
//   `RegisterDynamicAuthProvider`, `RegisterXaaAuthProvider` and
//   `OnDidChangeDynamicAuthProviderTokens`, implemented by
//   `Environment/AuthenticationProvider.rs` over the
//   `ExtHostAuthentication$getSessionsFromChallenges`,
//   `$createSessionFromChallenges`, `$registerDynamicAuthProvider`,
//   `$registerXaaAuthProvider` and
//   `$onDidChangeDynamicAuthProviderTokens` routes; `CreateSession` now
//   forwards an `Options` object (or `{}`) to `$createSession`.
// - Notebook: `Common::Notebook::WorkbenchNotebook` now exposes `SearchInNotebooks`,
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
// ===== End power/comments/LF/auth/notebook trait callers =====

// ===== Testing result serialization / diff reviver / cancel command (append-only) =====
//
// Comment-only status note; the testing routes above keep their wire
// shapes. The "Limits" notes about latest-diff-only replay and no
// Mountain cancel command are superseded:
// - `$acceptDiff` (`ExtHostTesting$acceptDiff` / `test.acceptDiff`): Mountain
//   `MainThreadTesting.publishDiff` now accumulates every published batch per
//   controller in `Feature.MainThread.Testing.Diffs`, and
//   `subscribeToDiffs` builds a full reviver batch - an
//   `IncrementPendingExtHosts` op, Add ops for every test item in
//   `Feature.MainThread.Testing.Items`, then every accumulated batch in
//   publish order - and sends it to this route. Sky `InstallTests.ReviveDiffOp`
//   revives every `TestsDiffOp` code (Add, Update, DocumentSynced,
//   Remove/Retire/IncrementPendingExtHosts/AddTag/RemoveTag).
// - `$cancelExtensionTestRun` (`ExtHostTesting$cancelExtensionTestRun` /
//   `test.cancelExtensionTestRun`): Mountain now has a standalone
//   `cancelExtensionTestRun` Track effect (`MainThreadTesting`, claimed in
//   generated SurfaceDescriptor Effect rows from `Store::Upstream::EffectClaim`) reachable through
//   `DispatchFrontendCommand`. It sends this route and finalizes the matching
//   Mountain run record as `cancelled` (or every non-terminal run when no run
//   id is given): `phase: "Cancelled"`, `finishedAt`/`cancelledAt`,
//   `sky://tests/run-ended`, `ActiveRuns` removal, then
//   `PublishTestRunResults` (`ResultsPublished`). State machine:
//   `RunStarted -> Cancelled -> ResultsPublished`. Sky `InstallTests` forwards
//   the workbench `onDidCancelTestRun` event through that effect first (only
//   in non-native shells: stock `MainThreadTesting` owns the native listener)
//   and falls back to a direct `cocoon:notify` when the effect route is absent.
// - `$publishTestResults` (`ExtHostTesting$publishTestResults`): Mountain
//   `SerializeTestRun` now fills each serialized task state's `messages` from
//   stored `$appendTestMessagesInRun` entries, attaches each task's stored
//   output buffers as `output`, and sets per-task `hasCoverage` from the
//   stored `$appendCoverage` entries naming that task (not run-wide).
// ===== End testing result serialization / diff reviver / cancel command =====

// ===== Low-frequency callback senders / status bar / output visibility / Sky depth (append-only) =====
//
// Comment-only status note; the low-frequency callback routes above keep their wire shapes.
// Several "Limits" bullets are superseded:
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
// - Task problem matchers: no literal Mountain sender. The stock workbench
//   `ITaskService` owns `ProblemMatcherStarted`/`ProblemMatcherEnded` and Sky's
//   task bridge forwards them through the dynamic `cocoon:notify` bridge as
//   `ExtHostTaskService$onDidStartTaskProblemMatchers`/
//   `$onDidEndTaskProblemMatchers`; Mountain keeps no local task runner.
// - `$handleTextSearchResult` now has a Mountain sender: the `findTextInFiles`
//   generic-request handler (the Relay wire of
//   `MainThreadWorkspaceShape.$startTextSearch`, owned by Mountain
//   `GenericRequest/FindTextInFiles`) streams one `{ requestId, result:
//   IFileMatch }` notification per matched file through the
//   `ExtHostWorkspace$handleTextSearchResult` reverse route and answers the
//   `ITextSearchComplete` shape.
// - `$provideShare` has no Mountain sender and needs none on the stock path:
//   the workbench `MainThreadShare` owns the callback on the native route,
//   Rest's telemetry-consent rewrite forces `workbench.experimental.share.enabled`
//   off, and Mountain's `WindowProvider` stores the registrations only with no
//   Land share flow.
// - Task callbacks (`$resolveTask`, `$resolveVariables`, `$findExecutable`,
//   `$jsonTasksSupported`) are stock-renderer-owned: the workbench
//   `MainThreadTask` calls them on the native raw path, Sky's non-native task
//   bridge already sends `$resolveVariables`/`$findExecutable` through the
//   dynamic `cocoon:request` bridge, and Mountain's `tasks:*` family is
//   forwarded to the Node tier with no native task resolver.
// - Sky: `InstallSearch` fans out one `search:findFiles` call per include glob
//   per folder (multi-glob queries), and `InstallEditorAndOutput.OutputHide`
//   closes the Output view exactly like upstream
//   `MainThreadOutputService.$close`. `InstallTasksAndDecorations` has no
//   `ITaskService.onDidStateChange` listener: workbench-started task start/end
//   is not reported to Mountain (see its Limits), and `sky://task/completed`
//   is only relayed to `cel:task:completed` by `InstallDeadChannelListeners`.
//   Custom-editor backups/edits (no hot-exit backup, no ext-host document text)
//   and the `InstallSCM` observables were handled by the SCM/testing routes and
//   remain documented limits where noted in those modules.
// ===== End low-frequency callback senders / status bar / output visibility / Sky depth =====

// ===== Workbench callbacks: tree-view/comment/diff/data-channel/profile/custom-editor/LF routes (append-only) =====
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
//   numeric; the resource is normalized with `NormalizeURI`. Each has the
//   `ExtHostDataChannels$<method>` canonical key plus the bare `$<method>`
//   alias; the data-channel receive callback also accepts
//   `dataChannels.onDidReceiveData`.
// - Profile content: `ExtHostProfileContentHandlers$readProfile` /
//   `$readProfile` / `profileContent.readProfile` (request) ->
//   `$readProfile(id, idOrUri, token)`; `$saveProfile` (request) ->
//   `$saveProfile(id, name, content, token)`. `idOrURI` stays a string when
//   supplied as one and is normalized to URI components otherwise.
// - Custom editors (`ExtHostCustomEditorsShape`): the seven navigation
//   callbacks missing from the base callback table are appended here:
//   `$resolveCustomTextEditorNavigation` (request),
//   `$disposeCustomTextEditorNavigation` (notification),
//   `$revealCustomTextEditorRange` (request),
//   `$captureCustomTextEditorViewState` (request),
//   `$restoreCustomTextEditorViewState` (request),
//   `$releaseCustomTextEditorViewState` (notification) and
//   `$revealCustomEditorOutlineSymbol` (request). `$resolveCustomEditorOutline`
//   already lives in the custom-editor table. Each has the canonical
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

/** Reads a positional or named argument for one workbench callback route. */

export default (Payload: any, Index: number, Key: string): any => {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
