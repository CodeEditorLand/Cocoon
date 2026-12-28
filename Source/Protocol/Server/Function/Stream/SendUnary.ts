/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/SendUnary.ts: sends one framed unary message followed by gRPC trailers.
 *
 * @module Protocol/Server/Function/Stream/SendUnary
 */

import * as http2 from "node:http2";

import { gRPCStatus } from "@codeeditorland/wind/Target/Transport/Codec.js";

import Frame from "../../../Relay/Function/Codec/Frame.js";

/** Sends one framed unary message followed by gRPC trailers. */
export default (
	Stream: http2.ServerHttp2Stream,

	Payload: Buffer,

	Status: number = gRPCStatus.Ok,

	Message: string = "",
): void => {

	if (Stream.destroyed || Stream.closed) {
		return;
	}

	const Trailers: http2.OutgoingHttpHeaders = {
		"grpc-status": String(Status),
	};

	if (Message) {
		Trailers["grpc-message"] = encodeURIComponent(Message);
	}

	try {
		Stream.respond(
			{ ":status": 200, "content-type": "application/grpc" },

			{ waitForTrailers: true },
		);

		Stream.on("wantTrailers", () => {
			try {
				Stream.sendTrailers(Trailers);
			} catch {
				/* swallow-policy: justified idempotent stream teardown */
			}
		});

		Stream.end(Frame(Payload));
	} catch {
		/* swallow-policy: justified idempotent stream teardown */
	}
};
