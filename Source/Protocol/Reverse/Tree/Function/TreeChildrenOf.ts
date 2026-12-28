/**
 * # Cocoon/Source/Protocol/Reverse/Tree/Function/TreeChildrenOf.ts: TreeChildrenOf.
 *
 * @module Protocol/Reverse/Tree/Function/TreeChildrenOf
 */

import TreeItemOf from "./TreeItemOf.js";

/** Extracts the children from an `ExtHostTreeViews.$getChildren` reply. */

export default (Result: any): any[] => {

	if (!Array.isArray(Result) || Result.length === 0) return [];

	const First = Result[0];

	if (!Array.isArray(First) || First.length < 1) return [];

	return First.slice(1)
		.map(TreeItemOf)
		.filter((Each: any) => Each !== undefined);
};
