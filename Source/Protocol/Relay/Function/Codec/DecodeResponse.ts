/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/DecodeResponse.ts: decodes `Vine.GenericResponse`.
 *
 * @module Protocol/Relay/Function/Codec/DecodeResponse
 */

import { DecodeGenericResponse } from "@codeeditorland/wind/Target/Transport/Codec.js";

import type DecodedResponse from "../../Interface/DecodedResponse.js";

/** Decodes `Vine.GenericResponse`. */
export default (Bytes: Buffer): DecodedResponse => {

	const Decoded = DecodeGenericResponse(Bytes);

	const Result = Buffer.from(Decoded.Result);

	if (Decoded.Error) {
		return {
			Error: {
				Code: Decoded.Error.Code,

				Data: Buffer.from(Decoded.Error.Data),

				Message: Decoded.Error.Message,
			},

			RequestIdentifier: Decoded.RequestIdentifier,

			Result,
		};
	}

	return { RequestIdentifier: Decoded.RequestIdentifier, Result };
};
