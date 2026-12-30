/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/DecodeRequest.ts: decodes `Vine.GenericRequest`.
 *
 * @module Protocol/Relay/Function/Codec/DecodeRequest
 */

import { DecodeGenericRequest } from "@codeeditorland/wind/Target/Transport/Codec.js";

import type DecodedRequest from "../../Interface/DecodedRequest.js";

/** Decodes `Vine.GenericRequest` (used by tests and the wire contract). */
export default (Bytes: Buffer): DecodedRequest => {

	const Decoded = DecodeGenericRequest(Bytes);

	return {
		Method: Decoded.Method,

		Parameter: Buffer.from(Decoded.Parameter),

		RequestIdentifier: Decoded.RequestIdentifier,
	};
};
