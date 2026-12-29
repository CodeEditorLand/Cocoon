/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Route/TrustMCPRequestRoutes.ts: TrustMCPRequestRoutes.
 *
 * @module Protocol/Reverse/MCP/Trust/Route/TrustMCPRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CreateGeneratedRoutes from "../../../Core/Dispatch/Function/CreateGeneratedRoutes.js";

/** MCP launch-resolution request routes. */

const TrustMCPRequestRoutes: Record<string, ReverseRoute> = {
	...CreateGeneratedRoutes("Request", [
		"$resolveMcpLaunch",

		"ExtHostMcp$resolveMcpLaunch",
	]),
};

export default TrustMCPRequestRoutes;
