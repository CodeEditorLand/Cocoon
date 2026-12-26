/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/SCMHistoryRoutes.ts: SCMHistoryRoutes.
 *
 * @module Protocol/Reverse/SCM/History/Value/SCMHistoryRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import SCMHistoryRequestRoute from "../Function/SCMHistoryRequestRoute.js";

import SCMHistoryMethodTable from "./SCMHistoryMethodTable.js";

// SCM history provider requests that previously had no reverse route. Both
// Sky's `scm.*` wire names and the vanilla `ExtHostSCM$*` spellings map to the
// same ext-host method (see `extHostSCM.js`: `$provideHistoryItemChanges`,
// `$provideHistoryItemRefs`, `$resolveHistoryItem`,
// `$resolveHistoryItemChatContext`,
// `$resolveHistoryItemChangeRangeChatContext` and
// `$resolveHistoryItemRefsCommonAncestor`).

const SCMHistoryRoutes: Record<string, ReverseRoute> = {};

for (const Entry of SCMHistoryMethodTable) {

	const Route = SCMHistoryRequestRoute(
		Entry.Wire,

		Entry.Proxy,

		Entry.Build,
	);

	SCMHistoryRoutes[Entry.Wire] = Route;

	SCMHistoryRoutes[`ExtHostSCM$${Entry.Proxy.slice(1)}`] = Route;
}

export default SCMHistoryRoutes;
