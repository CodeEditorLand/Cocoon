/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/DocumentKeyOf.ts: DocumentKeyOf.
 *
 * @module Protocol/Reverse/Documents/Function/DocumentKeyOf
 */

/** Stable map key for one URI component record. */

export default (Uri: any): string => {

	return JSON.stringify([
		Uri?.scheme ?? "",

		Uri?.authority ?? "",

		Uri?.path ?? "",

		Uri?.query ?? "",

		Uri?.fragment ?? "",
	]);
};
