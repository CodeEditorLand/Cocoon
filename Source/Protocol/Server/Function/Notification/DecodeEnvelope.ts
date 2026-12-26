/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/DecodeEnvelope.ts: decodes `Vine.Envelope`.
 *
 * @module Protocol/Server/Function/Notification/DecodeEnvelope
 */

import { DecodeEnvelope as DecodeEnvelopeBytes } from "@codeeditorland/wind/Target/Transport/Codec.js";

import type DecodedEnvelope from "../../Interface/DecodedEnvelope.js";

/** Decodes `Vine.Envelope`. */
export default (Bytes: Buffer): DecodedEnvelope => {

	const Decoded = DecodeEnvelopeBytes(Bytes);

	const Out: {
		Notification?: Buffer;

		Request?: Buffer;

		Response?: Buffer;

		Cancel?: Buffer;

		ChannelID: number;
	} = { ChannelID: Decoded.ChannelId };

	if (Decoded.Notification !== undefined) {
		Out.Notification = Buffer.from(Decoded.Notification);
	}

	if (Decoded.Request !== undefined) {
		Out.Request = Buffer.from(Decoded.Request);
	}

	if (Decoded.Response !== undefined) {
		Out.Response = Buffer.from(Decoded.Response);
	}

	if (Decoded.Cancel !== undefined) {
		Out.Cancel = Buffer.from(Decoded.Cancel);
	}

	return Out;
};
