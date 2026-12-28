/**
 * # Cocoon/Source/Debug/Server/Function/Stop.ts: stops the Debug server listener.
 *
 * @module Cocoon/Debug/Server/Function/Stop
 */

import State from "../Value/State.js";

/** Stops the listener and resolves when the socket is closed. */
export default (): Promise<void> => {

	const Server = State.ServerInstance;

	State.ServerInstance = null;

	State.ReadyPromise = null;

	State.ResolveReady = null;

	State.RejectReady = null;

	if (!Server) return Promise.resolve();

	return new Promise<void>((Resolve) => {
		try {
			Server.closeAllConnections?.();

			Server.close(() => Resolve());
		} catch {
			Resolve();
		}
	});
};
