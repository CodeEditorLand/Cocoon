/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Route/TrustMCPNotificationRoutes.ts: TrustMCPNotificationRoutes.
 *
 * @module Protocol/Reverse/MCP/Trust/Route/TrustMCPNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import MCPServersOf from "../Function/MCPServersOf.js";

/** Workspace-trust and MCP notification routes. */

const TrustMCPNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [MCPServersOf(Payload)],
	),

	ExtHostMcp$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [MCPServersOf(Payload)],
	),
};

export default TrustMCPNotificationRoutes;
