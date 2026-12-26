/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/DetachExtHost.ts: clears the registered ext-host sink.
 *
 * @module Protocol/Server/Function/ExtHost/DetachExtHost
 */

import type ExtHostSink from "../../Interface/ExtHostSink.js";

import State from "../../Value/State.js";

/** Clears the registered ext-host sink (optionally only when it is `Sink`). */
export default (Sink?: ExtHostSink): void => {

	if (!Sink || State.ExtHost === Sink) {
		State.ExtHost = undefined;
	}
};
