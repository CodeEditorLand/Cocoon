/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/LevelsOf.ts: LevelsOf.
 *
 * @module Protocol/Reverse/Testing/Function/LevelsOf
 */

/** Extracts an optional test-expansion depth (`-1` means infinite). */

export default (Payload: any): number => {

	const Raw =
		Payload?.levels ??
		Payload?.level ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	return typeof Raw === "number" && Number.isFinite(Raw) ? Raw : -1;
};
