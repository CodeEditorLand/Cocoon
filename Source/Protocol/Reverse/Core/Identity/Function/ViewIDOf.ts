/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/ViewIDOf.ts: ViewIDOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/ViewIDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts the view id from a payload (`viewId`, falling back to `viewType`). */

export default (Payload: any, Method: string): string => {

	const ViewID = Payload?.viewId ?? Payload?.viewType;

	if (
		(typeof ViewID !== "string" && typeof ViewID !== "number") ||
		String(ViewID).length === 0
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewId:${Method}`,
		);
	}

	return String(ViewID);
};
