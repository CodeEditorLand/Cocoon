/**
 * # Cocoon/Test/Support/Environment.ts: one shared test environment save/restore owner.
 *
 * @module Test/Support/Environment
 *
 * ## Contract
 *
 * - `SetEnvironment(Key, Value)`: records one original `process.env` value once, then sets or deletes the key.
 * - `RestoreEnvironment()`: restores every recorded value and clears the saved map.
 * - `SavedEnvironment`: the one shared map of original values (re-exported by suite Value leaves).
 *
 * ## Limits
 *
 * - Process environment only; suite-specific global/module resets stay with the suite ResetEnvironment leaf.
 */

const SavedEnvironment = new Map<string, string | undefined>();

const SetEnvironment = (Key: string, Value: string | undefined): void => {
	if (!SavedEnvironment.has(Key)) SavedEnvironment.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
};

const RestoreEnvironment = (): void => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnvironment.clear();
};

export { RestoreEnvironment, SavedEnvironment, SetEnvironment };

export default SetEnvironment;
