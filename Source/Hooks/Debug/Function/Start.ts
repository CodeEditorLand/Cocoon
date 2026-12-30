/**
 * # Cocoon/Source/Hooks/Debug/Function/Start.ts: starts the debug server when enabled.
 *
 * @module Hooks/Debug/Function/Start
 */

import StartDebug from "../../../Debug/Server/Function/Start.js";

import HooksEnabled from "../../Enabled/Function/HooksEnabled.js";

/** Starts the debug server when the optional Debug hook is enabled. */
export default (): number | null => {

	if (!HooksEnabled("Debug")) return null;

	return StartDebug();
};
