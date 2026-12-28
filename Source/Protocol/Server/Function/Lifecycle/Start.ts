/**
 * # Cocoon/Source/Protocol/Server/Function/Lifecycle/Start.ts: starts the Cocoon Vine gRPC server.
 *
 * @module Protocol/Server/Function/Lifecycle/Start
 */

import * as http2 from "node:http2";

import State from "../../Value/State.js";

import HandleStream from "../Request/HandleStream.js";

import MessageOf from "../Stream/MessageOf.js";

import PortNumber from "../Stream/PortNumber.js";

import SendTrailersOnly from "../Stream/SendTrailersOnly.js";

import StatusOf from "../Stream/StatusOf.js";

/**
 * Starts the Cocoon Vine gRPC server on `127.0.0.1:${COCOON_GRPC_PORT || 50052}`.
 * Returns the active server (starting it if necessary).
 */
export default (): http2.Http2Server => {

	if (State.Active) {
		return State.Active;
	}

	const Port = PortNumber();

	const Server = http2.createServer();

	Server.on("session", (Session: http2.ServerHttp2Session) => {
		State.Sessions.add(Session);

		Session.on("close", () => State.Sessions.delete(Session));

		Session.on("error", () => State.Sessions.delete(Session));
	});

	Server.on(
		"stream",

		(
			Stream: http2.ServerHttp2Stream,

			Headers: http2.IncomingHttpHeaders,
		) => {
			HandleStream(Stream, Headers).catch((Failure: unknown) => {
				SendTrailersOnly(
					Stream,

					StatusOf(Failure),

					MessageOf(Failure),
				);
			});
		},
	);

	Server.on("error", (Failure: Error) => {
		console.error("[cocoon] gRPC server error:", Failure.message);
	});

	Server.listen(Port, "127.0.0.1", () => {
		console.log(
			`[cocoon] Vine gRPC server listening on 127.0.0.1:${Port} (cocoon-main)`,
		);
	});

	State.Active = Server;

	return Server;
};
