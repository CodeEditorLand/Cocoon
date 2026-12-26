/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Function/TrustMCPArgumentOf.ts: TrustMCPArgumentOf.
 *
 * @module Protocol/Reverse/MCP/Trust/Function/TrustMCPArgumentOf
 */

// ============================================================================
// END language-feature resolve/release and inline-completion lifecycle
// ============================================================================

// =========================================================================
// Workspace-trust notifications and MCP state routes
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

/** Reads a positional or named argument for one workspace-trust/MCP route payload. */

export default (Payload: any, Index: number, Key: string): any => {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
