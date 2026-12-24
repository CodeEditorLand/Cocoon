/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/ScmHistoryRoutes.ts: ScmHistoryRoutes.
 *
 * @module Protocol/Reverse/SCM/History/Value/ScmHistoryRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import ScmHistoryRequestRoute from "../Function/ScmHistoryRequestRoute.js";

import ScmHistoryMethodTable from "./ScmHistoryMethodTable.js";

// SCM history provider requests that previously had no reverse route. Both
// Sky's `scm.*` wire names and the vanilla `ExtHostSCM$*` spellings map to the
// same ext-host method (see `extHostSCM.js`: `$provideHistoryItemChanges`,
// `$provideHistoryItemRefs`, `$resolveHistoryItem`,
// `$resolveHistoryItemChatContext`,
// `$resolveHistoryItemChangeRangeChatContext` and
// `$resolveHistoryItemRefsCommonAncestor`).

const ScmHistoryRoutes: Record<string, ReverseRoute> = {};

for (const Entry of ScmHistoryMethodTable) {
	const Route = ScmHistoryRequestRoute(
		Entry.Wire,

		Entry.Proxy,

		Entry.Build,
	);

	ScmHistoryRoutes[Entry.Wire] = Route;

	ScmHistoryRoutes[`ExtHostSCM$${Entry.Proxy.slice(1)}`] = Route;
}

export default ScmHistoryRoutes;
