/**
 * # Cocoon/Source/Protocol/Reverse/Language/SemanticToken/Function/SemanticTokenBytes.ts: SemanticTokenBytes.
 *
 * @module Protocol/Reverse/Language/SemanticToken/Function/SemanticTokenBytes
 */

/** Reads the raw bytes of a semantic-token reply (`VSBuffer`, view or array). */

const Fn = (Value: any): Uint8Array | undefined => {

	if (!Value) return undefined;

	if (Value instanceof Uint8Array) return Value;

	if (ArrayBuffer.isView(Value)) {
		return new Uint8Array(
			Value.buffer,

			Value.byteOffset,

			Value.byteLength,
		);
	}

	if (Value instanceof ArrayBuffer) return new Uint8Array(Value);

	if (typeof Value === "object" && Value.buffer !== undefined) {
		return Fn(Value.buffer);
	}

	return undefined;
};

export default Fn;
