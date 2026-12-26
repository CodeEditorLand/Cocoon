/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/StatusOf.ts: maps a thrown value to a gRPC status code.
 *
 * @module Protocol/Server/Function/Stream/StatusOf
 */

import {
	gRPCError,
	gRPCStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Maps a thrown value to a gRPC status code. */
export default (Failure: unknown): number => {

	if (Failure instanceof gRPCError) {
		return Failure.Status;
	}

	return gRPCStatus.Internal;
};
