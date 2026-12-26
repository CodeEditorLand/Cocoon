/**
 * # Cocoon/Source/Debug/Server/Function/CocoonPort.ts: configured Cocoon Debug server port.
 *
 * @module Cocoon/Debug/Server/Function/CocoonPort
 */

/** Reads `DebugServerPortCocoon`, defaulting to 9934. */
export default (): number => {

	const V = process.env.DebugServerPortCocoon;

	const N = V ? Number.parseInt(V, 10) : Number.NaN;

	return Number.isFinite(N) ? N : 9934;
};
