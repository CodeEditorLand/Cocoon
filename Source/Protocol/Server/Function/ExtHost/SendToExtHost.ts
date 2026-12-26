/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/SendToExtHost.ts: writes one frame to the registered ext-host sink.
 *
 * @module Protocol/Server/Function/ExtHost/SendToExtHost
 */

import State from "../../Value/State.js";

/** Writes one frame to the registered ext-host sink; `false` when detached. */
export default (Bytes: Uint8Array): boolean => {

	if (!State.ExtHost) return false;

	State.ExtHost.Send(Bytes);

	return true;
};
