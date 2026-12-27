/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/DocumentKeyOf.ts: DocumentKeyOf.
 *
 * @module Protocol/Reverse/Documents/Function/DocumentKeyOf
 */

/** Stable map key for one URI component record. */

export default (URI: any): string => {
	return JSON.stringify([
		URI?.scheme ?? "",

		URI?.authority ?? "",

		URI?.path ?? "",

		URI?.query ?? "",

		URI?.fragment ?? "",
	]);
};
