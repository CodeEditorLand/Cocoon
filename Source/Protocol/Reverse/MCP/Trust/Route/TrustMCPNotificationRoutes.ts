/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Route/TrustMCPNotificationRoutes.ts: TrustMCPNotificationRoutes.
 *
 * @module Protocol/Reverse/MCP/Trust/Route/TrustMCPNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import MCPServersOf from "../Function/MCPServersOf.js";

import TrustMCPArgumentOf from "../Function/TrustMCPArgumentOf.js";

/** Workspace-trust and MCP notification routes. */

const TrustMCPNotificationRoutes: Record<string, ReverseRoute> = {

	$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [MCPServersOf(Payload)],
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
			TrustMCPArgumentOf(Payload, 0, "id"),

			TrustMCPArgumentOf(Payload, 1, "message"),
		],
	),

	$stopMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [TrustMCPArgumentOf(Payload, 0, "id")],
	),

	ExtHostMcp$onDidChangeMcpServerDefinitions: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$onDidChangeMcpServerDefinitions",

		(Payload: any) => [MCPServersOf(Payload)],
	),

	ExtHostMcp$sendMessage: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$sendMessage",

		(Payload: any) => [
			TrustMCPArgumentOf(Payload, 0, "id"),

			TrustMCPArgumentOf(Payload, 1, "message"),
		],
	),

	ExtHostMcp$stopMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$stopMcp",

		(Payload: any) => [TrustMCPArgumentOf(Payload, 0, "id")],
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

export default TrustMCPNotificationRoutes;
