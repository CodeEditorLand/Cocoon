/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Route/TrustMCPRequestRoutes.ts: TrustMCPRequestRoutes.
 *
 * @module Protocol/Reverse/MCP/Trust/Route/TrustMCPRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../../Core/Dispatch/Function/CallRoute.js";

import TrustMCPArgumentOf from "../Function/TrustMCPArgumentOf.js";

/** MCP launch-resolution request routes. */

const TrustMCPRequestRoutes: Record<string, ReverseRoute> = {

	$resolveMcpLaunch: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			TrustMCPArgumentOf(Payload, 0, "collectionId"),

			TrustMCPArgumentOf(Payload, 1, "label"),
		],
	),

	ExtHostMcp$resolveMcpLaunch: CallRoute(
		"Request",

		"ExtHostMcp",

		"$resolveMcpLaunch",

		(Payload: any) => [
			TrustMCPArgumentOf(Payload, 0, "collectionId"),

			TrustMCPArgumentOf(Payload, 1, "label"),
		],
	),
};

export default TrustMCPRequestRoutes;
