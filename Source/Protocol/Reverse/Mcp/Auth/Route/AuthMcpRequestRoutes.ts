/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Auth/Route/AuthMcpRequestRoutes.ts: AuthMcpRequestRoutes.
 *
 * @module Protocol/Reverse/Mcp/Auth/Route/AuthMcpRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import AuthMcpArgumentOf from "../Function/AuthMcpArgumentOf.js";

/** MCP transport request routes. */

const AuthMcpRequestRoutes: Record<string, ReverseRoute> = {
	$expandEnvironmentVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$expandEnvironmentVariables",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "launch"),

			AuthMcpArgumentOf(Payload, 1, "expansion") ??
				AuthMcpArgumentOf(
					Payload,

					1,

					"environmentVariableExpansion",
				),
		],
	),

	$resolveMcpPolicyVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpPolicyVariables",

		(Payload: any) => [
			Array.isArray(Payload) ? Payload : (Payload?.values ?? []),
		],
	),

	$substituteVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$substituteVariables",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "workspaceFolder") ??
				AuthMcpArgumentOf(Payload, 0, "folder"),

			AuthMcpArgumentOf(Payload, 1, "value") ??
				AuthMcpArgumentOf(Payload, 1, "launch"),
		],
	),

	$waitForInitialCollectionProviders: CallRoute(
		"Request",

		"ExtHostMcp",

		"$waitForInitialCollectionProviders",

		() => [],
	),

	ExtHostMcp$expandEnvironmentVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$expandEnvironmentVariables",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "launch"),

			AuthMcpArgumentOf(Payload, 1, "expansion") ??
				AuthMcpArgumentOf(
					Payload,

					1,

					"environmentVariableExpansion",
				),
		],
	),

	ExtHostMcp$resolveMcpPolicyVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpPolicyVariables",

		(Payload: any) => [
			Array.isArray(Payload) ? Payload : (Payload?.values ?? []),
		],
	),

	ExtHostMcp$substituteVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$substituteVariables",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "workspaceFolder") ??
				AuthMcpArgumentOf(Payload, 0, "folder"),

			AuthMcpArgumentOf(Payload, 1, "value") ??
				AuthMcpArgumentOf(Payload, 1, "launch"),
		],
	),

	ExtHostMcp$waitForInitialCollectionProviders: CallRoute(
		"Request",

		"ExtHostMcp",

		"$waitForInitialCollectionProviders",

		() => [],
	),
};

export default AuthMcpRequestRoutes;
