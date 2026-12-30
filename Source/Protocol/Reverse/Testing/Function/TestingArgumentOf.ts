/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/TestingArgumentOf.ts: TestingArgumentOf.
 *
 * @module Protocol/Reverse/Testing/Function/TestingArgumentOf
 */

/* ──────────────────────────────────────────────────────────────────────────
 * Terminal provider callback senders (append-only note).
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
// Testing callbacks and result notifications.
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
//     `Cocoon:Reverse:MissingTestFollowupID:...`.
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
//     `$setDefaultRunProfiles`. These Sky paths are the non-native fallback:
//     under native extension-host RPC stock `MainThreadTesting` registers the
//     ext-host controller, cancel listener, result/profile forwarders and
//     controller/profile/diff ownership itself (`SkyTestingAdapter.NativeExtensionHostOwns()`),
//     so Sky does not register a second copy.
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
//   - `$cancelExtensionTestRun` from the workbench `onDidCancelTestRun` goes
//     through Mountain's standalone `cancelExtensionTestRun` Track effect
//     (Sky `InstallTests` non-native fallback; stock `MainThreadTesting` owns
//     the native listener), which sends this route and finalizes the matching
//     Mountain run record; a direct Cocoon cancel leaves the run record to be
//     finalized when the ext host reports `$finishedExtensionTestRun`.
// =========================================================================

/** Reads a positional or named argument for one testing route. */

export default (Payload: any, Index: number, Key: string): any => {
	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
