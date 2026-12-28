/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackArgumentOf.ts: ExtHostCallbackArgumentOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackArgumentOf
 */

// =========================================================================
// Ext-host callbacks: storage value broadcast, telemetry level init/change,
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
//   `Track/Effect/CreateEffectForRequest/Storage/CreateEffect.rs` after the ext host's own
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
//   (request). `workspaceFolder` is normalized with `NormalizeURI` so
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
//   senders (see the canonical-URI/edit-session section below):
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

export default (
	Payload: any,

	Index: number,

	Key: string,
): any => {

	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
