/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Auth/Route/AuthMCPRequestRoutes.ts: AuthMCPRequestRoutes.
 *
 * @module Protocol/Reverse/MCP/Auth/Route/AuthMCPRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import AuthMCPArgumentOf from "../Function/AuthMCPArgumentOf.js";

/** MCP transport request routes. */

const AuthMCPRequestRoutes: Record<string, ReverseRoute> = {

	$expandEnvironmentVariables: CallRoute(
		"Request",

		"ExtHostMcp",

		"$expandEnvironmentVariables",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "launch"),

			AuthMCPArgumentOf(Payload, 1, "expansion") ??
				AuthMCPArgumentOf(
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
			AuthMCPArgumentOf(Payload, 0, "workspaceFolder") ??
				AuthMCPArgumentOf(Payload, 0, "folder"),

			AuthMCPArgumentOf(Payload, 1, "value") ??
				AuthMCPArgumentOf(Payload, 1, "launch"),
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
			AuthMCPArgumentOf(Payload, 0, "launch"),

			AuthMCPArgumentOf(Payload, 1, "expansion") ??
				AuthMCPArgumentOf(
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
			AuthMCPArgumentOf(Payload, 0, "workspaceFolder") ??
				AuthMCPArgumentOf(Payload, 0, "folder"),

			AuthMCPArgumentOf(Payload, 1, "value") ??
				AuthMCPArgumentOf(Payload, 1, "launch"),
		],
	),

	ExtHostMcp$waitForInitialCollectionProviders: CallRoute(
		"Request",

		"ExtHostMcp",

		"$waitForInitialCollectionProviders",

		() => [],
	),
};

export default AuthMCPRequestRoutes;
