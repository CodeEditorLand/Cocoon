/**
 * # Cocoon/Source/Hooks/Debug/Function/Stop.ts: stops the debug server when enabled.
 *
 * @module Hooks/Debug/Function/Stop
 */

import StopDebug from "../../../Debug/Server/Function/Stop.js";

import HooksEnabled from "../../Enabled/Function/HooksEnabled.js";

/** Stops the debug server when the optional Debug hook is enabled. */
export default (): Promise<void> => {

	if (!HooksEnabled("Debug")) return Promise.resolve();

	return StopDebug();
};
