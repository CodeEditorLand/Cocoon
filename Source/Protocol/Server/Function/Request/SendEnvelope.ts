/**
 * # Cocoon/Source/Protocol/Server/Function/Request/SendEnvelope.ts: writes one framed response `Envelope` on the open channel stream.
 *
 * @module Protocol/Server/Function/Request/SendEnvelope
 */

import * as http2 from "node:http2";

import Frame from "../../../Relay/Function/Codec/Frame.js";

import EncodeEnvelopeResponse from "../Notification/EncodeEnvelopeResponse.js";

/** Writes one framed response `Envelope` on the open channel stream. */
export default (
	Stream: http2.ServerHttp2Stream,

	Response: Buffer,

	ChannelID: number,
): void => {

	if (Stream.destroyed || Stream.closed) {
		return;
	}

	try {
		Stream.write(Frame(EncodeEnvelopeResponse(Response, ChannelID)));
	} catch {}
};
