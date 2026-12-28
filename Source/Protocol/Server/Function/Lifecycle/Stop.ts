/**
 * # Cocoon/Source/Protocol/Server/Function/Lifecycle/Stop.ts: stops the active Cocoon Vine gRPC server.
 *
 * @module Protocol/Server/Function/Lifecycle/Stop
 */

import State from "../../Value/State.js";

/**
 * Stops the active Cocoon Vine gRPC server: destroys open sessions, closes the
 * listener, and resolves when closed.
 */
export default (): Promise<void> => {

	const Server = State.Active;

	State.Active = undefined;

	for (const Session of State.Sessions) {
		try {
			Session.destroy();
		} catch {}
	}

	State.Sessions.clear();

	if (!Server) {
		return Promise.resolve();
	}

	return new Promise<void>((Resolve) => {
		try {
			Server.close(() => Resolve());
		} catch {
			Resolve();
		}
	});
};
