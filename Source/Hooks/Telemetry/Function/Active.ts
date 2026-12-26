/**
 * # Cocoon/Source/Hooks/Telemetry/Function/Active.ts: whether optional telemetry capture is active.
 *
 * @module Hooks/Telemetry/Function/Active
 */

import Configuration from "../../../Telemetry/Configuration/Function/ReadConfiguration.js";

import HooksEnabled from "../../Enabled/Function/HooksEnabled.js";

/** Whether optional telemetry capture is active for this process. */
export default (): boolean => {

	if (!HooksEnabled("Telemetry")) return false;

	return Configuration().Emit;
};
