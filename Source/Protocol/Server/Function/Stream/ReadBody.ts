/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/ReadBody.ts: buffers the full request body of a unary stream.
 *
 * @module Protocol/Server/Function/Stream/ReadBody
 */

import * as http2 from "node:http2";

import {
	GrpcError,
	GrpcStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Buffers the full request body of a unary stream. */
export default (Stream: http2.ServerHttp2Stream): Promise<Buffer> => {
	return new Promise((Resolve, Reject) => {
		const Chunks: Buffer[] = [];

		let Settled = false;

		const Finish = (Failure?: unknown): void => {
			if (Settled) {
				return;
			}

			Settled = true;

			if (Failure !== undefined) {
				Reject(Failure);

				return;
			}

			Resolve(Buffer.concat(Chunks));
		};

		Stream.on("data", (Chunk: Buffer | string) => {
			Chunks.push(
				typeof Chunk === "string"
					? Buffer.from(Chunk)
					: Buffer.from(Chunk),
			);
		});

		Stream.on("end", () => Finish());

		Stream.on("error", (Failure: Error) => Finish(Failure));

		Stream.on("aborted", () =>
			Finish(new GrpcError(GrpcStatus.Canceled, "Cocoon:Server:Aborted")),
		);

		Stream.on("close", () => {
			if (!Stream.complete) {
				Finish(
					new GrpcError(GrpcStatus.Canceled, "Cocoon:Server:Closed"),
				);
			}
		});
	});
};
