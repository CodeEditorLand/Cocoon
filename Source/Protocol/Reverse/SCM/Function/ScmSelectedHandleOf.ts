/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/ScmSelectedHandleOf.ts: ScmSelectedHandleOf.
 *
 * @module Protocol/Reverse/SCM/Function/ScmSelectedHandleOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Normalizes the optional `$setSelectedSourceControl` handle. */

export default (Raw: any): number | undefined => {
	if (Raw === undefined || Raw === null || Raw === "") return undefined;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && /^\d+$/.test(Raw)) return Number(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		"Cocoon:Reverse:InvalidSelectedHandle:$setSelectedSourceControl",
	);
};
