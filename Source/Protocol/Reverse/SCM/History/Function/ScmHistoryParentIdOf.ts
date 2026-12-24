/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Function/ScmHistoryParentIdOf.ts: ScmHistoryParentIdOf.
 *
 * @module Protocol/Reverse/SCM/History/Function/ScmHistoryParentIdOf
 */

/** Extracts an optional SCM history-item parent id from a payload. */

export default (Payload: any): string | undefined => {
	const Raw = Payload?.historyItemParentId ?? Payload?.parentId;

	if (typeof Raw === "string") return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	return undefined;
};
