/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/EncodeResponse.ts: encodes `Vine.GenericResponse`.
 *
 * @module Protocol/Relay/Function/Codec/EncodeResponse
 */

import {
	EncodeGenericResponse,
	type RPCError as CodecRPCError,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Encodes `Vine.GenericResponse` (used by tests and the wire contract). */
export default (
	RequestIdentifier: number,

	Result: Buffer,

	Error?: { Code: number; Message: string; Data?: Buffer },
): Buffer => {

	const Response: {
		RequestIdentifier: number;

		Result: Uint8Array;

		Error?: CodecRPCError;
	} = { RequestIdentifier, Result };

	if (Error) {
		Response.Error = {
			Code: Error.Code,

			Data: Error.Data ?? Buffer.alloc(0),

			Message: Error.Message,
		};
	}

	return Buffer.from(EncodeGenericResponse(Response));
};
