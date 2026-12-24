/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/ViewIdOf.ts: ViewIdOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/ViewIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts the view id from a payload (`viewId`, falling back to `viewType`). */

export default (Payload: any, Method: string): string => {
	const ViewId = Payload?.viewId ?? Payload?.viewType;

	if (
		(typeof ViewId !== "string" && typeof ViewId !== "number") ||
		String(ViewId).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewId:${Method}`,
		);
	}

	return String(ViewId);
};
