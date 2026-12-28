/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/LowFrequencyArgumentOf.ts: LowFrequencyArgumentOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/LowFrequencyArgumentOf
 */

// ============================================================================
// Grouped low-frequency ext-host callbacks.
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
// - `$onMissingCsp` has a Mountain sender (see the low-frequency callback note below):
//   `WebviewProvider::SetWebviewHTMLImpl` scans the HTML for a
//   `content-security-policy` token and sends `ExtHostWebviews$onMissingCsp`
//   best-effort on each set; the scan is a substring check, not an HTML parser.
// - `$onDidChangeActiveNativeWindowHandle` has a Mountain sender:
//   `Binary/Main/AppLifecycle/Close.rs` sends it on `WindowEvent::Focused`
//   with the base64 Windows `HWND` bytes (or `null` on blur and on
//   non-Windows); there is no startup send, so the ext host learns the handle
//   on the first focus event.
// - `$acceptWorkspaceFolderLocations` has a Mountain sender: the
//   `getWorkspaceFolderLocations` Track effect and workspace-folder updates
//   send one `{ folder, locations }` row per folder with the folder URI as
//   its only location (`FolderLocationService` has no Land counterpart).
// - `$provideCanonicalUri` has a Mountain sender in the canonical-URI section:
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
// - Task problem matchers have a Mountain sender: a local task whose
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

/** Reads a positional or named argument for one low-frequency callback route. */

export default (
	Payload: any,

	Index: number,

	Key: string,
): any => {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
