/**
 * # Cocoon/Source/Debug/Server/Function/SafeSerialize.ts: best-effort JSON serialization.
 *
 * @module Cocoon/Debug/Server/Function/SafeSerialize
 */

/**
 * Best-effort JSON serialization. Returns `null` for `undefined`, `V` itself
 * when `JSON.stringify` succeeds, and `String(V)` when it throws (cycles,
 * BigInt).
 */
export default (V: unknown): unknown => {

	if (V === undefined) return null;

	try {
		JSON.stringify(V);

		return V;
	} catch {
		return String(V);
	}
};
