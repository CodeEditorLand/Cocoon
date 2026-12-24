/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/ScmCallbackHandleOf.ts: ScmCallbackHandleOf.
 *
 * @module Protocol/Reverse/SCM/Function/ScmCallbackHandleOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Normalizes a required SCM callback handle (number or numeric string). */

export default (Raw: any, Method: string): number => {
	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};
