/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Function/SCMHistoryRefsOf.ts: SCMHistoryRefsOf.
 *
 * @module Protocol/Reverse/SCM/History/Function/SCMHistoryRefsOf
 */

/** Extracts an SCM history-item-ref list, defaulting to an empty array. */

export default (Payload: any): any[] => {

	const Raw = Payload?.historyItemRefs ?? Payload?.refs;

	return Array.isArray(Raw) ? Raw : [];
};
