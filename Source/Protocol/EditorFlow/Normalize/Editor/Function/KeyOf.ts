/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/KeyOf.ts: KeyOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/KeyOf
 */

/** Stable map key for one URI component record (matches `Reverse.ts`). */

export default (URI: any): string => {
	return JSON.stringify([
		URI?.scheme ?? "",

		URI?.authority ?? "",

		URI?.path ?? "",

		URI?.query ?? "",

		URI?.fragment ?? "",
	]);
};
