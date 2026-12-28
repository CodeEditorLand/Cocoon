/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/EncodeEnvelopeResponse.ts: encodes an `Envelope` carrying a `GenericResponse`.
 *
 * @module Protocol/Server/Function/Notification/EncodeEnvelopeResponse
 */

import { EncodeEnvelopeResponse as EncodeEnvelopeResponseBytes } from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Encodes an `Envelope` carrying a `GenericResponse` (field 3). */
export default (Response: Buffer, ChannelID: number): Buffer => {

	return Buffer.from(EncodeEnvelopeResponseBytes(Response, ChannelID));
};
