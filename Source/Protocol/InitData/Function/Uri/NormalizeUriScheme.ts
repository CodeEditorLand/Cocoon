/**
 * # Cocoon/Source/Protocol/InitData/Function/Uri/NormalizeUriScheme.ts: normalizes one URI scheme, falling back when invalid.
 *
 * @module Protocol/InitData/Function/Uri/NormalizeUriScheme
 */

/** Normalizes one URI scheme, falling back to `Fallback` when invalid. */
export default (Value: unknown, Fallback: string = "fiddee"): string => {
	const Candidate =
		typeof Value === "string" ? Value.trim().toLowerCase() : "";

	return /^[a-z][a-z0-9+.-]*$/.test(Candidate) ? Candidate : Fallback;
};
