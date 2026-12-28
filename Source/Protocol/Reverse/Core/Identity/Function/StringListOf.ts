/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/StringListOf.ts: StringListOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/StringListOf
 */

/** Normalizes an optional list of tree-item handles. */

export default (Value: any): string[] | undefined => {

	if (!Array.isArray(Value)) return undefined;

	return Value.map((Each: any) =>
		typeof Each === "string" ? Each : String(Each ?? ""),
	).filter((Each: string) => Each.length > 0);
};
