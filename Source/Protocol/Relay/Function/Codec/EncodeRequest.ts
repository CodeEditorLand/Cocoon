/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/EncodeRequest.ts: encodes `Vine.GenericRequest`.
 *
 * @module Protocol/Relay/Function/Codec/EncodeRequest
 */

import { EncodeGenericRequest } from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Encodes `Vine.GenericRequest`. */
export default (
	RequestIdentifier: number,

	Method: string,

	Parameter: Buffer,
): Buffer => {

	return Buffer.from(
		EncodeGenericRequest({ Method, Parameter, RequestIdentifier }),
	);
};
