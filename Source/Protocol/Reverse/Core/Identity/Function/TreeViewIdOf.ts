/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/TreeViewIdOf.ts: TreeViewIdOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/TreeViewIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts a required tree-view id (`Primary`, falling back to `viewId`). */

export default (Payload: any, Method: string, Primary: string): string => {
	const Raw = Payload?.[Primary] ?? Payload?.viewId;

	if (
		(typeof Raw === "string" || typeof Raw === "number") &&
		String(Raw).length > 0
	) {
		return String(Raw);
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingViewId:${Method}`,
	);
};
