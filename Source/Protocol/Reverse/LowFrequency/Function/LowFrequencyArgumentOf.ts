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
// - `$handleTextSearchResult` has a Mountain sender: the `findTextInFiles`
//   generic-request handler (the Relay wire for
//   `MainThreadWorkspaceShape.$startTextSearch`) runs Mountain's `TextSearch`
//   and streams each matched file as `{ requestId, result }` through the
//   `ExtHostWorkspace$handleTextSearchResult` reverse route, so the ext host's
//   `findTextInFiles` callback receives its hits; the reply is the
//   `ITextSearchComplete` shape.
// - `$provideShare` has no Mountain sender and needs none on the stock path:
//   the workbench `MainThreadShare` owns the callback on the native
//   extension-host RPC route, Rest's telemetry-consent rewrite forces
//   `workbench.experimental.share.enabled` off, and Mountain's `WindowProvider`
//   only stores the registered providers (`RegisterShareProvider`/
//   `GetShareProviders`) with no Land share flow.
// - Task problem matchers have no literal Mountain sender: the stock workbench
//   `ITaskService` owns matcher events and Sky's task bridge forwards them
//   through the dynamic `cocoon:notify` bridge
//   (`ExtHostTaskService$onDidStartTaskProblemMatchers`/
//   `$onDidEndTaskProblemMatchers`); Mountain keeps no local task runner.
// - `$resolveTask`, `$resolveVariables`, `$findExecutable` and
//   `$jsonTasksSupported` are stock-renderer-owned: the workbench
//   `MainThreadTask` calls these ext-host callbacks on the native raw path,
//   Sky's non-native task bridge already sends `$resolveVariables` and
//   `$findExecutable` through the dynamic `cocoon:request` bridge, and
//   Mountain's `tasks:*` wire family is forwarded to the Node tier with no
//   native task resolver. No Land literal sender is added.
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
