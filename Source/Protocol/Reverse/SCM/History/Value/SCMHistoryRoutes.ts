/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/SCMHistoryRoutes.ts: SCMHistoryRoutes.
 *
 * @module Protocol/Reverse/SCM/History/Value/SCMHistoryRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CreateGeneratedRoutes from "../../../Core/Dispatch/Function/CreateGeneratedRoutes.js";

import SCMHistoryMethodTable from "./SCMHistoryMethodTable.js";

// SCM history provider requests derived from generated RouteFacts and served
// by the generated codec adapters. Both Sky's `scm.*` wire names and the
// vanilla `ExtHostSCM$*` spellings map to the same ext-host method.

const SCMHistoryRoutes: Record<string, ReverseRoute> = {};

for (const Entry of SCMHistoryMethodTable) {
	Object.assign(
		SCMHistoryRoutes,

		CreateGeneratedRoutes("Request", [
			Entry.Body.Wire,

			`ExtHostSCM$${Entry.Body.Proxy.slice(1)}`,
		]),
	);
}

export default SCMHistoryRoutes;
