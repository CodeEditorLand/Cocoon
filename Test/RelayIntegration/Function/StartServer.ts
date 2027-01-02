/**
 * # Cocoon/Test/RelayIntegration/Function/StartServer.ts: starts a minimal real gRPC-over-HTTP/2 responder for the Relay integration tests.
 *
 * @module Test/RelayIntegration/Function/StartServer
 */

import * as http2 from "node:http2";

import DecodeRequest from "../../../Source/Protocol/Relay/Function/Codec/DecodeRequest.js";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import Unframe from "../../../Source/Protocol/Relay/Function/Codec/Unframe.js";

import type Captured from "../Interface/Captured.js";

import type LiveServer from "../Interface/LiveServer.js";

/** Starts a minimal real gRPC-over-HTTP/2 responder on loopback. */
export default async (
	Token: string,

	Secure?: { Key: Buffer; Cert: Buffer },
): Promise<LiveServer> => {
	const Requests: Captured[] = [];

	const Handler = (
		Stream: http2.ServerHttp2Stream,

		Headers: http2.IncomingHttpHeaders,
	) => {
		const Chunks: Buffer[] = [];

		Stream.on("data", (Chunk: Buffer) => Chunks.push(Buffer.from(Chunk)));

		Stream.on("end", () => {
			const Message = Unframe(Buffer.concat(Chunks));

			if (Headers["x-vine-auth-token"] !== Token) {
				Stream.respond(
					{ ":status": 200, "content-type": "application/grpc" },

					{ waitForTrailers: true },
				);

				Stream.on("wantTrailers", () => {
					Stream.sendTrailers({
						"grpc-message": "invalid%20session%20token",

						"grpc-status": "16",
					});
				});

				Stream.end();

				return;
			}

			const Decoded = DecodeRequest(Message!);

			Requests.push({
				Args: JSON.parse(Decoded.Parameter.toString("utf8")),

				Headers,

				Method: Decoded.Method,

				Path: String(Headers[":path"]),
			});

			const Result = JSON.stringify({
				args: JSON.parse(Decoded.Parameter.toString("utf8")),

				method: Decoded.Method,

				path: String(Headers[":path"]),

				token: String(Headers["x-vine-auth-token"]),
			});

			Stream.respond(
				{ ":status": 200, "content-type": "application/grpc" },

				{ waitForTrailers: true },
			);

			Stream.on("wantTrailers", () => {
				Stream.sendTrailers({ "grpc-status": "0" });
			});

			Stream.end(
				Frame(
					EncodeResponse(
						Decoded.RequestIdentifier,

						Buffer.from(Result, "utf8"),
					),
				),
			);
		});
	};

	const Server = Secure
		? http2.createSecureServer({ cert: Secure.Cert, key: Secure.Key })
		: http2.createServer();

	Server.on("stream", Handler);

	await new Promise<void>((Resolve) =>
		Server.listen(0, "127.0.0.1", () => Resolve()),
	);

	const Address = Server.address() as any;

	return {
		Close: () =>
			new Promise<void>((Resolve) => {
				Server.close(() => Resolve());
			}),

		Port: Address.port,

		Requests,
	};
};
