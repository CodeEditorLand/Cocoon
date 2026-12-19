/**
 * # Cocoon/Source/Telemetry/PostHog/Identifier.ts: PostHog distinct-id derivation for Cocoon.
 *
 * @module Telemetry/PostHog/Identifier
 *
 * ## Contract
 *
 * - `ResolveDistinctIdentifier(Seed: string) -> string` (default export): returns `Seed` when non-empty, else `land-dev-<USER|USERNAME|unknown>`.
 * - An empty seed MUST fall back rather than yield an empty id (mechanism: `Seed.length > 0` check).
 *
 * ## Limits
 *
 * - Does not hash or anonymize the username; the raw OS username appears in the distinct ID.
 * - Does not persist an identifier across processes; it is derived per call.
 * - Reads only `USER` and `USERNAME`; other account sources are ignored.
 */

/** Returns `Seed` when non-empty, else `land-dev-<USER|USERNAME|unknown>`. */
export default (Seed: string): string => {
	if (Seed.length > 0) return Seed;

	const Username =
		process.env["USER"] ?? process.env["USERNAME"] ?? "unknown";

	return `land-dev-${Username}`;
};
