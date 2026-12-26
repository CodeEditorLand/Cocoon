/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Auth/Function/AuthMCPArgumentOf.ts: AuthMCPArgumentOf.
 *
 * @module Protocol/Reverse/MCP/Auth/Function/AuthMCPArgumentOf
 */

// ============================================================================
// END LM binary data-part buffers and notebook serializer/status-bar
// reverse routes
// ============================================================================

// =========================================================================
// Authentication dynamic-provider notifications and MCP transport
// routes.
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

/** Reads a positional or named argument for one auth/MCP route. */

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
