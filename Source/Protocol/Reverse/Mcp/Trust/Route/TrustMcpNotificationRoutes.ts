/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Trust/Route/TrustMcpNotificationRoutes.ts: TrustMcpNotificationRoutes.
 *
 * @module Protocol/Reverse/Mcp/Trust/Route/TrustMcpNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import McpServersOf from "../Function/McpServersOf.js";

import TrustMcpArgumentOf from "../Function/TrustMcpArgumentOf.js";

/** Workspace-trust and MCP notification routes. */

const TrustMcpNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [McpServersOf(Payload)],
	),

	$onDidChangeWorkspaceTrustedFolders: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidChangeWorkspaceTrustedFolders",

		() => [],
	),

	$onDidGrantWorkspaceTrust: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidGrantWorkspaceTrust",

		() => [],
	),

	$sendMessage: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$sendMessage",

		(Payload: any) => [
			TrustMcpArgumentOf(Payload, 0, "id"),

			TrustMcpArgumentOf(Payload, 1, "message"),
		],
	),

	$stopMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [TrustMcpArgumentOf(Payload, 0, "id")],
	),

	ExtHostMcp$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [McpServersOf(Payload)],
	),

	ExtHostMcp$sendMessage: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$sendMessage",

		(Payload: any) => [
			TrustMcpArgumentOf(Payload, 0, "id"),

			TrustMcpArgumentOf(Payload, 1, "message"),
		],
	),

	ExtHostMcp$stopMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [TrustMcpArgumentOf(Payload, 0, "id")],
	),

	ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidChangeWorkspaceTrustedFolders",

		() => [],
	),

	ExtHostWorkspace$onDidGrantWorkspaceTrust: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$onDidGrantWorkspaceTrust",

		() => [],
	),
};

export default TrustMcpNotificationRoutes;
