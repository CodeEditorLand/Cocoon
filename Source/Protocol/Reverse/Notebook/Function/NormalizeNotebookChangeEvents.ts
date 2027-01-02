/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/NormalizeNotebookChangeEvents.ts: NormalizeNotebookChangeEvents.
 *
 * @module Protocol/Reverse/Notebook/Function/NormalizeNotebookChangeEvents
 */

import NormalizeNotebookItem from "./NormalizeNotebookItem.js";

// ===== End extension test-runner methods ($extensionTestsExecute / $test_*) =====

// ===== tabGroups onDidChangeTabs / precise onDidChangeTabGroups =====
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
//   updates and stay consistent across Sky's tab snapshots; Mountain's
//   `MainThreadEditors` keeps no `closeTab`/`moveTab` mirror writer (the
//   generated MainThread ownership gate refused those wire methods and the
//   stock renderer owns the close flow).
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
// - Extension-initiated `tabGroups.close` is handled by the stock renderer
//   `MainThreadEditorTabs` on the native route; Mountain's `MainThreadEditors`
//   keeps no `closeTab` mirror writer, so the mirror and ext-host tab model
//   update only from the next `sky:editor:tabsChanged` snapshot diff.
// - Empty snapshots are recorded in `EditorFlow.TabGroups` but not forwarded
//   (vanilla `$acceptEditorTabModel` asserts an active group).

// ===== End tabGroups onDidChangeTabs / precise onDidChangeTabGroups =====

// ===== Misc stale-limit corrections and verification notes =====
//
// ## Contract (stale limits corrected)
//
// - `$provideCanonicalUri`: superseded by the canonical-URI section below - Mountain's
//   `WorkspaceProvider.ProvideCanonicalUri` now sends the reverse request from
//   `IsResourceTrusted` for non-`file` schemes with a registered provider.
// - `$handleTextSearchResult`: now has a Mountain sender. The `findTextInFiles`
//   generic-request handler (Relay wire of `MainThreadWorkspaceShape.
//   $startTextSearch`) runs Mountain's `TextSearch` and sends one
//   `{ requestId, result: IFileMatch }` notification per matched file through
//   the `ExtHostWorkspace$handleTextSearchResult` reverse route, returning the
//   `ITextSearchComplete` shape to the ext host; the hand table's
//   `ExtHostWorkspace$handleTextSearchResult` alias stays for Sky-origin calls.
// - `$provideShare`: `WindowProvider.RegisterShareProvider`/`GetShareProviders`
//   store and list providers only; the workbench's stock `MainThreadShare` owns
//   the callback on the native route, Rest's telemetry-consent rewrite forces
//   `workbench.experimental.share.enabled` off, and Mountain has no share
//   channel or Sky UI flow. No Mountain sender is added.
// - Task callbacks (`$resolveTask`, `$resolveVariables`, `$findExecutable`,
//   `$jsonTasksSupported`): stock-renderer-owned. The workbench's `MainThreadTask`
//   calls them on the native raw path; Sky's non-native task bridge already
//   sends `$resolveVariables` and `$findExecutable` through the dynamic
//   `cocoon:request` bridge; Mountain's `tasks:*` family is forwarded to the
//   Node tier and keeps no local task resolver. No Mountain sender is added.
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
// - Cocoon browser worker variant: `WebWorker` hosting runs `RunWorker`,
//   which selects the upstream browser DOM `extensionHostWorker.js` original
//   when the Rest output carries it (`ResolveWorkerEntry`, flavor
//   `ExtensionHostWorker`) and hosts it in a `worker_threads` worker behind
//   the thin `BrowserWorkerEntry` DOM-worker shim; otherwise it runs the
//   Node `extensionHostProcess.js` original. Cocoon itself still produces no
//   browser Worker bundle; the original is compiled by Rest.
// - Verification debt: these edits are static-only; no
//   Maintain generation ledger, Wind `Target/` bundle, build or test run was
//   produced, so the checked-in receipts remain historical until regenerated.
//
// ## Limits
//
// - This section adds no route keys; it corrects the stale comments
//   above and records what remains unimplemented.

// ===== End misc stale-limit corrections and verification notes =====

// ===== Canonical-URI and edit-session-identity provider senders =====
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
//   Track `$updateWorkspaceFolders`, `Workspace::Provider::WorkspaceProviderTrait::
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
//   (ext-host callbacks and low-frequency callbacks).
// - `$provideEditSessionIdentityMatch` is only driven against identities
//   already recorded for other folders of the same scheme (Land has no edit
//   session store/resume flow yet); `$getEditSessionIdentifier` is not a
//   separate public API entry point.
// - Canonical-URI resolution is best-effort and workspace trust remains
//   workspace-level, so the resolved URI does not change the trust answer.
// - `AnnounceWorkspaceFolderIdentity` runs sequentially for added folders and
//   awaits each reverse round trip; a missing provider or failed request
//   leaves the folder update successful.

// ===== End canonical-URI and edit-session-identity provider senders =====

// ===== Stale-limit verification and tree icon preservation (append-only) =====
//
// Comment-only status note; no route keys are added or renamed here.
//
// ## Contract (stale limits verified against current source)
//
// - `$provideCanonicalUri`: has a Mountain sender in the canonical-URI section
//   (`WorkspaceProvider.ProvideCanonicalUri`, invoked by `IsResourceTrusted`
//   for non-`file` schemes with a registered provider); the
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
// - Task problem matchers: no literal Mountain sender. The stock workbench
//   `ITaskService` owns `ProblemMatcherStarted`/`ProblemMatcherEnded` and Sky's
//   task bridge forwards them through the dynamic `cocoon:notify` bridge as
//   `ExtHostTaskService$onDidStartTaskProblemMatchers`/
//   `$onDidEndTaskProblemMatchers`; Mountain keeps no local task runner.
// - `$onWillShutdown`: has a Mountain sender (`Entry::Run` sends
//   `ExtHostPower$onWillShutdown` before graceful shutdown).
// - `$shellEnvChange` `isTrusted`: the earlier bullet saying Sky always sends
//   `false` was stale; Sky now derives `isTrusted` from the per-terminal
//   `shellIntegrationNonce` (`VSCODE_NONCE`), true only on a matching nonce.
// - `$handleTextSearchResult` now has a Mountain sender (`FindTextInFiles`,
//   the `findTextInFiles` generic-request handler); `$provideShare`,
//   `$resolveTask`, `$resolveVariables`, `$findExecutable` and
//   `$jsonTasksSupported` remain stock-renderer-owned (the non-native task
//   bridge reaches `$resolveVariables`/`$findExecutable` through Cocoon's
//   dynamic `cocoon:request`), and `$onDidChangeSpeedLimit` is an exposed
//   sender with no caller yet.
// - Cocoon browser worker variant: `WebWorker` hosting runs `RunWorker`,
//   which selects the upstream browser DOM `extensionHostWorker.js` original
//   when the Rest output carries it and hosts it in a `worker_threads` worker
//   behind the thin `BrowserWorkerEntry` DOM-worker shim; otherwise it runs
//   the Node `extensionHostProcess.js` original (`Port.ts`, `Worker.ts`,
//   `Hosting.ts`, `Variants.ts`). Cocoon itself produces no browser Worker
//   bundle; the original is compiled by Rest.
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

// ===== End stale-limit verification and tree icon preservation =====

// ===== Notebook document-change buffer revival and editor-properties forwarding (append-only) =====
//
// ## Contract
//
// - `ExtHostNotebookDocuments$acceptModelChanged` (notification) is overridden
//   here (append-only `Object.assign`, later assignment wins) so notebook
//   document changes carrying outputs round-trip real buffers: raw events of
//   kind 8 (`Output`, `outputs[].items[]`) and kind 9 (`OutputItem`,
//   `outputItems[]`) are normalized so each item's `valueBytes`/`value`
//   becomes a real Rest `VSBuffer` (via the existing
//   `NormalizeNotebookItem` helper), then the event value is wrapped in
//   `SerializableObjectWithBuffers` and passed to
//   `ExtHostNotebookDocuments.$acceptModelChanged(uri, wrapped, isDirty,
//   newMetadata)`. Sky's `InstallNotebooks` non-native fallback sends `[uri,
//   { value: { rawEvents, versionId } }, dirty, metadata]` through
//   `cocoon:notify` for kinds 1, 2, 5, 7, 8, 9, 10 and 12 (kind 11 ->
//   `newMetadata`; kinds 6, 13 and 100 skipped), matching stock
//   `MainThreadNotebookDocuments`; the `sky://notebook/document-changed`
//   channel was dead and removed.
// - Editor properties need no new route: the existing
//   `ExtHostNotebookEditors$acceptEditorPropertiesChanged` route forwards
//   `[editorId, { selections: { selections }, visibleRanges: { ranges } }]`
//   to `ExtHostNotebookEditors.$acceptEditorPropertiesChanged`. The dead
//   `sky://notebook/editor-properties-changed` channel was removed; Sky's
//   non-native `InstallNotebooks` fallback forwards workbench
//   `INotebookEditor.onDidChangeSelection`/`onDidChangeVisibleRanges`
//   listeners through `cocoon:notify`. State machine: NotebookEditorOpened ->
//   PropertiesChanged -> Notified.
// - The unprefixed `$acceptModelChanged` and `ExtHostDocuments$acceptModelChanged`
//   keys stay owned by the text-document routes; only the prefixed notebook
//   name is overridden.
//
// ## Limits
//
// - Raw events of kinds other than 8/9 are forwarded untouched (they carry no
//   output buffers). Cell DTOs in `ModelChange` (`kind: 1`) splices are not
//   rebuilt here; Sky's non-native `InstallNotebooks` fallback forwards kinds
//   1, 2, 5, 7, 8, 9, 10 and 12 exactly like stock
//   `MainThreadNotebookDocuments` (kind 11 -> `newMetadata`; kinds 6, 13 and
//   100 skipped), and the `sky://notebook/document-changed` /
//   `sky://notebook/editor-properties-changed` channels were dead and removed.
// - When the Rest `VSBuffer`/`SerializableObjectWithBuffers` classes cannot be
//   loaded, output items keep plain `valueBytes` records and the event uses a
//   plain `{ value }` envelope (same degradation as the LM binary-buffer routes).

/** Revives output-item buffers in kind 8/9 notebook raw change events. */

export default async (RawEvents: any): Promise<any[]> => {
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
						Items.push(await NormalizeNotebookItem(Item));
					}

					OutputCopy.items = Items;
				}

				Outputs.push(OutputCopy);
			}

			Copy.outputs = Outputs;
		} else if (Copy.kind === 9 && Array.isArray(Copy.outputItems)) {
			const Items: any[] = [];

			for (const Item of Copy.outputItems) {
				Items.push(await NormalizeNotebookItem(Item));
			}

			Copy.outputItems = Items;
		}

		Out.push(Copy);
	}

	return Out;
};
