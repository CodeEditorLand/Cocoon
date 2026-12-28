/**
 * # Cocoon/Source/Protocol/Reverse/Tree/Function/TreeItemHandleOf.ts: TreeItemHandleOf.
 *
 * @module Protocol/Reverse/Tree/Function/TreeItemHandleOf
 */

/** Extracts the item handle from a tree-child payload. */

export default (Payload: any): string | undefined => {

	const Raw = Array.isArray(Payload)

		? Payload[1]
		: (Payload?.treeItemHandle ?? Payload?.elementHandle);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	return undefined;
};
