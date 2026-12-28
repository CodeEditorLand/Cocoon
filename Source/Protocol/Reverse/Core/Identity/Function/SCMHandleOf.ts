/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/SCMHandleOf.ts: SCMHandleOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/SCMHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a required SCM handle, coercing numeric strings. */

export default (Payload: any, Method: string): string | number => {

	const Raw =
		Payload?.handle ?? Payload?.sourceControlHandle ?? Payload?.scmHandle;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) {
		return /^\d+$/.test(Raw) ? Number(Raw) : Raw;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};
