/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Auth/Route/AuthMcpNotificationRoutes.ts: AuthMcpNotificationRoutes.
 *
 * @module Protocol/Reverse/Mcp/Auth/Route/AuthMcpNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import AuthMcpArgumentOf from "../Function/AuthMcpArgumentOf.js";

import AuthMcpStartOptionsOf from "../Function/AuthMcpStartOptionsOf.js";

/** Authentication and MCP transport notification routes. */

const AuthMcpNotificationRoutes: Record<string, ReverseRoute> = {
	$onDidChangeDynamicAuthProviderTokens: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "authProviderId") ??
				AuthMcpArgumentOf(Payload, 0, "providerId"),

			AuthMcpArgumentOf(Payload, 1, "clientId"),

			AuthMcpArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	$onDidUnregisterAuthenticationProvider: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "id") ??
				AuthMcpArgumentOf(Payload, 0, "providerId"),
		],
	),

	$startMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "id"),

			AuthMcpStartOptionsOf(Payload),
		],
	),

	ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "authProviderId") ??
				AuthMcpArgumentOf(Payload, 0, "providerId"),

			AuthMcpArgumentOf(Payload, 1, "clientId"),

			AuthMcpArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	ExtHostAuthentication$onDidUnregisterAuthenticationProvider: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "id") ??
				AuthMcpArgumentOf(Payload, 0, "providerId"),
		],
	),

	ExtHostMcp$startMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			AuthMcpArgumentOf(Payload, 0, "id"),

			AuthMcpStartOptionsOf(Payload),
		],
	),
};

export default AuthMcpNotificationRoutes;
