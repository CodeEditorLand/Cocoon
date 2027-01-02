/**
 * # Cocoon/Test/Latency/Function/ResetEnvironment.ts: restores process.env after each latency test.
 *
 * @module Test/Latency/Function/ResetEnvironment
 */

import SavedEnvironment from "../Value/SavedEnvironment.js";

/** Restore saved environment values and clear the saved map. */
export default (): void => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnvironment.clear();
};
