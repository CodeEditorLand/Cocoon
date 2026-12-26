/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/KeyOf.ts: KeyOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/KeyOf
 */

/** Stable map key for one URI component record (matches `Reverse.ts`). */

export default (Uri: any): string => {

	return JSON.stringify([
		Uri?.scheme ?? "",

		Uri?.authority ?? "",

		Uri?.path ?? "",

		Uri?.query ?? "",

		Uri?.fragment ?? "",
	]);
};
