/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMSelectedHandleOf.ts: SCMSelectedHandleOf.
 *
 * @module Protocol/Reverse/SCM/Function/SCMSelectedHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Normalizes the optional `$setSelectedSourceControl` handle. */

export default (Raw: any): number | undefined => {

	if (Raw === undefined || Raw === null || Raw === "") return undefined;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		"Cocoon:Reverse:InvalidSelectedHandle:$setSelectedSourceControl",
	);
};
