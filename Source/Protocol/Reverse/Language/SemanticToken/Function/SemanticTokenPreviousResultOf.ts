/**
 * # Cocoon/Source/Protocol/Reverse/Language/SemanticToken/Function/SemanticTokenPreviousResultOf.ts: SemanticTokenPreviousResultOf.
 *
 * @module Protocol/Reverse/Language/SemanticToken/Function/SemanticTokenPreviousResultOf
 */

// ===== End notebook ModelChange cell-output buffer revival =====

// ===== Semantic-token previousResultId coercion (append-only) =====
//
// ## Contract
//
// - `$provideDocumentSemanticTokens(handle, resource, previousResultId, token)`:
//   the compiled extHost `ExtHostLanguageFeatures.$provideDocumentSemanticTokens`
//   forwards `previousResultId` to `DocumentSemanticTokensAdapter`, whose
//   `_previousResults` map is keyed by the numeric DTO id (`_nextResultId`,
//   starting at 1; `0` means no previous result). Mountain threads Sky's
//   previousResultId as a string (the extHost adapter id digits, or a
//   handle-scoped `"<handle>:<id>"` result id); this route coerces it to that
//   non-negative integer so a valid incremental request is not dropped to 0.
//   A missing, empty, negative or non-numeric value becomes 0.
// - `$provideDocumentRangeSemanticTokens(handle, resource, range, token)`:
//   the compiled extHost range method takes no previousResultId argument and
//   always answers result id 0; the route is re-stated here only so both
//   semantic-token routes share the same decoded reply shape.
// - MUST NOT change the result id type in the reply: `DecodeSemanticTokens`
//   returns the numeric DTO `id`, and Sky scopes it as a string for Monaco.

/**
 * Coerces a threaded previous result id (string, number or DTO object) to the
 * non-negative integer the compiled extHost semantic-token adapter expects.
 */

const Fn = function (Value: any): number {

	const DigitsOf = (Raw: any): string | null => {
		if (typeof Raw === "number" && Number.isInteger(Raw) && Raw >= 0) {
			return String(Raw);
		}

		if (typeof Raw === "string") {
			const Trimmed = Raw.trim();

			if (/^\d+$/.test(Trimmed)) return Trimmed;

			// Sky's full-token result id is handle-scoped; accept the raw
			// adapter id suffix if a scoped id reaches this boundary.
			const Scoped = /^\d+:(\d+)$/.exec(Trimmed);

			if (Scoped) return Scoped[1]!;
		}

		return null;
	};

	if (Value && typeof Value === "object" && !Array.isArray(Value)) {
		for (const Key of ["previousResultId", "resultId", "id"]) {
			const Digits = DigitsOf(Value[Key]);

			if (Digits !== null) return Number(Digits);
		}

		return 0;
	}

	const Digits = DigitsOf(Value);

	return Digits === null ? 0 : Number(Digits);
};

export default Fn;
