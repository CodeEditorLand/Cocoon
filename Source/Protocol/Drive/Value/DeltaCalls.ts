/**
 * # Cocoon/Source/Protocol/Drive/Value/DeltaCalls.ts: declared snapshot-delta call.
 *
 * @module Protocol/Drive/Value/DeltaCalls
 */

/** Declared snapshot-delta call used by `ApplyExtensionDelta`. */
const DeltaCalls: ReadonlyArray<{

	readonly Shape: string;

	readonly Method: string;
}> = [{ Method: "$deltaExtensions", Shape: "ExtHostExtensionServiceShape" }];

export default DeltaCalls;
