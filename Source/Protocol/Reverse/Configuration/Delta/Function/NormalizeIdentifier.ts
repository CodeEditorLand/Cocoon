/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/NormalizeIdentifier.ts: NormalizeIdentifier.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/NormalizeIdentifier
 */

/** Normalizes one extension identifier to `{ _lower, value }`. */

export default (Each: any): any => {

	if (typeof Each === "string") {
		return { _lower: Each.toLowerCase(), value: Each };
	}

	if (Each && typeof Each === "object") {
		const Value = String(Each.value ?? Each.Value ?? "");

		return {
			...Each,

			_lower: String(Each._lower ?? Each.Lower ?? Value.toLowerCase()),

			value: Value,
		};
	}

	return Each;
};
