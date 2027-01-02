/**
 * # Cocoon/Test/MainThreadOwnership/Function/SetEnvironment.ts: sets one environment variable and records its original value once.
 *
 * @module Test/MainThreadOwnership/Function/SetEnvironment
 */

import SavedEnvironment from "../Value/SavedEnvironment.js";

/** Record one variable's original value once, then set or delete it. */
export default (Key: string, Value: string | undefined): void => {
	if (!SavedEnvironment.has(Key)) SavedEnvironment.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
};
