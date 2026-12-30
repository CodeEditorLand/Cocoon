/**
 * # Cocoon/Source/Debug/Server/Function/Start.ts: starts the Cocoon Debug server.
 *
 * @module Cocoon/Debug/Server/Function/Start
 */

import * as HTTP from "node:http";

import State from "../Value/State.js";

import BoundPort from "./BoundPort.js";

import CocoonEnabled from "./CocoonEnabled.js";

import CocoonPort from "./CocoonPort.js";

import HandleRequest from "./HandleRequest.js";

import ParseMode from "./ParseMode.js";

/**
 * Starts the Cocoon DebugServer if the env explicitly enables the Cocoon
 * layer. Safe to call unconditionally - it no-ops otherwise. Returns the
 * resolved port (or `null` if the server did not start).
 */
export default (): number | null => {

	if (State.ServerInstance)

		return State.ServerInstance.listening ? BoundPort() : CocoonPort();

	const Mode = ParseMode();

	if (!CocoonEnabled(Mode)) return null;

	const Port = CocoonPort();

	const Server = HTTP.createServer((IncomingRequest, OutgoingResponse) => {
		HandleRequest(IncomingRequest, OutgoingResponse).catch((Err) => {
			try {
				OutgoingResponse.statusCode = 500;

				OutgoingResponse.setHeader("content-type", "application/json");

				OutgoingResponse.end(
					JSON.stringify({ error: String(Err?.stack ?? Err) }),
				);
			} catch {
				/* swallow-policy: justified idempotent response teardown */
			}
		});
	});

	State.ReadyPromise = new Promise<number>((Resolve, Reject) => {
		State.ResolveReady = Resolve;

		State.RejectReady = Reject;
	});

	Server.on("error", (Err: NodeJS.ErrnoException) => {
		process.stderr.write(
			`[CocoonDebug] listener error on ${Port}: ${Err.code ?? Err.message}\n`,
		);

		State.ServerInstance = null;

		State.ReadyPromise = null;

		State.RejectReady?.(
			new Error(`Debug:Server:Listen:${Err.code ?? Err.message}`),
		);

		State.ResolveReady = null;

		State.RejectReady = null;
	});

	Server.listen(Port, "127.0.0.1", () => {
		const Address = Server.address();

		const Bound =
			Address && typeof Address !== "string" ? Address.port : Port;

		process.stderr.write(
			`[CocoonDebug] Cocoon layer listening on http://127.0.0.1:${Bound} (mode=${Mode})\n`,
		);

		State.ResolveReady?.(Bound);

		State.ResolveReady = null;

		State.RejectReady = null;
	});

	State.ServerInstance = Server;

	return Port;
};
