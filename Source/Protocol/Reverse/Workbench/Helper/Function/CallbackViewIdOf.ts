/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackViewIdOf.ts: CallbackViewIdOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackViewIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import CallbackFirstOf from "./CallbackFirstOf.js";

/** Requires a non-empty view id from a positional array or named payload. */

export default (Payload: any, Method: string): string => {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: CallbackFirstOf(Payload, 0, ["viewId", "treeViewId", "id"]);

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
