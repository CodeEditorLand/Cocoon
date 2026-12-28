/**
 * # Cocoon/Source/Debug/Server/Function/Ready.ts: resolves the bound Debug server port.
 *
 * @module Cocoon/Debug/Server/Function/Ready
 */

import State from "../Value/State.js";

import BoundPort from "./BoundPort.js";

/** Resolves the actual bound port once the listener is ready. */
export default (): Promise<number> => {

	if (!State.ServerInstance) {
		return Promise.reject(new Error("Debug:Server:NotStarted"));
	}

	if (State.ServerInstance.listening) {
		return Promise.resolve(BoundPort());
	}

	if (State.ReadyPromise) return State.ReadyPromise;

	return Promise.reject(new Error("Debug:Server:NotStarted"));
};
