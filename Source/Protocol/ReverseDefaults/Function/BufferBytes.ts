/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/BufferBytes.ts: extracts bytes from one buffer-shaped value.
 *
 * @module Protocol/ReverseDefaults/Function/BufferBytes
 */

import DecodeBase64 from "./DecodeBase64.js";

/** Extracts bytes from one buffer-shaped value. */
export default function BufferBytes(Value: unknown): Uint8Array | undefined {

	if (Value === null || Value === undefined) return undefined;

	if (typeof Value === "string") return DecodeBase64(Value);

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
		if (Value.every((Each) => typeof Each === "number")) {
			return Uint8Array.from(Value as number[]);
		}

		return undefined;
	}

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["buffer"] !== undefined) {
			const FromBuffer = BufferBytes(Record["buffer"]);

			if (FromBuffer) return FromBuffer;
		}

		if (typeof Record["base64"] === "string") {
			return DecodeBase64(Record["base64"]);
		}

		if (typeof Record["data"] === "string") {
			return DecodeBase64(Record["data"]);
		}

		if (Record["data"] !== undefined) {
			const FromData = BufferBytes(Record["data"]);

			if (FromData) return FromData;
		}

		if (typeof Record["bytes"] === "string") {
			return DecodeBase64(Record["bytes"]);
		}

		if (Record["bytes"] !== undefined) {
			const FromBytes = BufferBytes(Record["bytes"]);

			if (FromBytes) return FromBytes;
		}
	}

	return undefined;
}
