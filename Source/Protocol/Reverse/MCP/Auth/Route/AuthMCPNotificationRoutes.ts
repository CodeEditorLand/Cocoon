/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Auth/Route/AuthMCPNotificationRoutes.ts: AuthMCPNotificationRoutes.
 *
 * @module Protocol/Reverse/MCP/Auth/Route/AuthMCPNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import AuthMCPArgumentOf from "../Function/AuthMCPArgumentOf.js";

import AuthMCPStartOptionsOf from "../Function/AuthMCPStartOptionsOf.js";

/** Authentication and MCP transport notification routes. */

const AuthMCPNotificationRoutes: Record<string, ReverseRoute> = {

	$onDidChangeDynamicAuthProviderTokens: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "authProviderId") ??
				AuthMCPArgumentOf(Payload, 0, "providerId"),

			AuthMCPArgumentOf(Payload, 1, "clientId"),

			AuthMCPArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	$onDidUnregisterAuthenticationProvider: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "id") ??
				AuthMCPArgumentOf(Payload, 0, "providerId"),
		],
	),

	$startMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "id"),

			AuthMCPStartOptionsOf(Payload),
		],
	),

	ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidChangeDynamicAuthProviderTokens",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "authProviderId") ??
				AuthMCPArgumentOf(Payload, 0, "providerId"),

			AuthMCPArgumentOf(Payload, 1, "clientId"),

			AuthMCPArgumentOf(Payload, 2, "tokens") ?? [],
		],
	),

	ExtHostAuthentication$onDidUnregisterAuthenticationProvider: CallRoute(
		"Notification",

		"ExtHostAuthentication",

		"$onDidUnregisterAuthenticationProvider",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "id") ??
				AuthMCPArgumentOf(Payload, 0, "providerId"),
		],
	),

	ExtHostMcp$startMcp: CallRoute(
		"Notification",

		"ExtHostMcp",

		"$startMcp",

		(Payload: any) => [
			AuthMCPArgumentOf(Payload, 0, "id"),

			AuthMCPStartOptionsOf(Payload),
		],
	),
};

export default AuthMCPNotificationRoutes;
