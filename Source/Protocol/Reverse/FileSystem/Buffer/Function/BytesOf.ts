/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/BytesOf.ts: BytesOf.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/BytesOf
 */

/**
 * Decodes one base64 / byte-array / VSBuffer-like value into bytes.
 * Strings that are not valid padded base64 are treated as UTF-8 text.
 */

const Fn = (Value: any): Uint8Array | undefined => {
	if (Value === null || Value === undefined) return undefined;

	if (typeof Value === "string") {
		const Compact = Value.replace(/\s+/g, "");

		if (
			Compact.length > 0 &&
			Compact.length % 4 === 0 &&
			/^[A-Za-z0-9+/]+={0,2}$/.test(Compact)
		) {
			try {
				return new Uint8Array(Buffer.from(Compact, "base64"));
			} catch {
				/* fall through to text */
			}
		}

		return new TextEncoder().encode(Value);
	}

	if (Value instanceof Uint8Array) return Value;

	if (typeof ArrayBuffer !== "undefined" && Value instanceof ArrayBuffer) {
		return new Uint8Array(Value);
	}

	if (ArrayBuffer.isView(Value)) {
		return new Uint8Array(
			Value.buffer,

			Value.byteOffset,

			Value.byteLength,
		);
	}

	if (Array.isArray(Value)) {
		if (Value.every((Each: any) => typeof Each === "number")) {
			return Uint8Array.from(
				Value.map((Each: any) => Number(Each) & 0xff),
			);
		}

		return undefined;
	}

	if (typeof Value === "object") {
		const Keys = Object.keys(Value);

		// JSON.stringify(Uint8Array) produces {"0":n,"1":n,...}.
		if (
			Keys.length > 0 &&
			Keys.every(
				(Key) => /^\d+$/.test(Key) && typeof Value[Key] === "number",
			)
		) {
			const Length = Math.max(...Keys.map(Number)) + 1;

			const Bytes = new Uint8Array(Length);

			for (const Key of Keys) {
				Bytes[Number(Key)] = Number(Value[Key]) & 0xff;
			}

			return Bytes;
		}

		for (const Field of [
			"buffer",

			"valueBytes",

			"ValueBytes",

			"bytes",

			"base64",

			"data",
		]) {
			if (
				Value[Field] !== undefined &&
				Value[Field] !== Value &&
				typeof Value[Field] !== "function"
			) {
				const Bytes = Fn(Value[Field]);

				if (Bytes) return Bytes;
			}
		}
	}

	return undefined;
};

export default Fn;
