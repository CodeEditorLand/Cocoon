/**
 * # Cocoon/Test/RelayIntegration/Function/ResetEnvironment.ts: restores `process.env` after each Relay integration test.
 *
 * @module Test/RelayIntegration/Function/ResetEnvironment
 */

import SavedEnvironment from "../Value/SavedEnvironment.js";

/** Restore every environment value saved by `SetEnvironment`. */
export default (): void => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnvironment.clear();
};
