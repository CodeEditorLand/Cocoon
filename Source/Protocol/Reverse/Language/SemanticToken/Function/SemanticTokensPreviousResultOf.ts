/**
 * # Cocoon/Source/Protocol/Reverse/Language/SemanticToken/Function/SemanticTokensPreviousResultOf.ts: SemanticTokensPreviousResultOf.
 *
 * @module Protocol/Reverse/Language/SemanticToken/Function/SemanticTokensPreviousResultOf
 */

/** Reads an optional semantic-token previous result id (number or DTO field). */

export default (Value: any): number => {

	if (typeof Value === "number" && Number.isFinite(Value)) return Value;

	if (
		typeof Value === "string" &&
		Value.length > 0 &&
		Number.isFinite(Number(Value))
	) {
		return Number(Value);
	}

	if (Value && typeof Value === "object") {
		for (const Key of ["previousResultId", "resultId", "id"]) {
			const Raw = Value[Key];

			if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

			if (
				typeof Raw === "string" &&
				Raw.length > 0 &&
				Number.isFinite(Number(Raw))
			) {
				return Number(Raw);
			}
		}
	}

	return 0;
};
