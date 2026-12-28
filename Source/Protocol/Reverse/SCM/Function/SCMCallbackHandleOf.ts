/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMCallbackHandleOf.ts: SCMCallbackHandleOf.
 *
 * @module Protocol/Reverse/SCM/Function/SCMCallbackHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Normalizes a required SCM callback handle (number or numeric string). */

export default (Raw: any, Method: string): number => {

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};
