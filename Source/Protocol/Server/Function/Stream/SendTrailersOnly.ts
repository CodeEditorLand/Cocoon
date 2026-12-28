/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/SendTrailersOnly.ts: answers with a trailers-only gRPC error response.
 *
 * @module Protocol/Server/Function/Stream/SendTrailersOnly
 */

import * as http2 from "node:http2";

/** Answers with a trailers-only gRPC error response. */
export default (
	Stream: http2.ServerHttp2Stream,

	Status: number,

	Message: string,
): void => {

	if (Stream.destroyed || Stream.closed) {
		return;
	}

	try {
		Stream.respond(
			{
				":status": 200,

				"content-type": "application/grpc",

				"grpc-message": encodeURIComponent(Message),

				"grpc-status": String(Status),
			},

			{ endStream: true },
		);
	} catch {
		/* swallow-policy: justified idempotent stream teardown */
	}
};
