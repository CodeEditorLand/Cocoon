/**
 * # Cocoon/Source/Protocol/Reverse/LanguageModel/Function/LanguageModelIdentifierOf.ts: LanguageModelIdentifierOf.
 *
 * @module Protocol/Reverse/LanguageModel/Function/LanguageModelIdentifierOf
 */

/** Normalizes an extension identifier to the ext-host `{ value, _lower }` record. */

export default (Value: any): any => {

	if (typeof Value === "string") {
		return { _lower: Value.toLowerCase(), value: Value };
	}

	if (Value && typeof Value === "object") {
		const Text = String(
			Value.value ??
				Value.Value ??
				Value.id ??
				Value.identifier?.value ??
				"",
		);

		return {
			...Value,

			_lower: String(Value._lower ?? Text.toLowerCase()),

			value: Text,
		};
	}

	return Value;
};
