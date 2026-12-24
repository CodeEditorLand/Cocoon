/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Trust/Route/TrustMcpRequestRoutes.ts: TrustMcpRequestRoutes.
 *
 * @module Protocol/Reverse/Mcp/Trust/Route/TrustMcpRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import TrustMcpArgumentOf from "../Function/TrustMcpArgumentOf.js";

/** MCP launch-resolution request routes. */

const TrustMcpRequestRoutes: Record<string, ReverseRoute> = {
	$resolveMcpLaunch: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			TrustMcpArgumentOf(Payload, 0, "collectionId"),

			TrustMcpArgumentOf(Payload, 1, "label"),
		],
	),

	ExtHostMcp$resolveMcpLaunch: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			TrustMcpArgumentOf(Payload, 0, "collectionId"),

			TrustMcpArgumentOf(Payload, 1, "label"),
		],
	),
};

export default TrustMcpRequestRoutes;
