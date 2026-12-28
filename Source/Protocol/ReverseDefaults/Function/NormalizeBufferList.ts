/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/NormalizeBufferList.ts: normalizes one explicit buffer list.
 *
 * @module Protocol/ReverseDefaults/Function/NormalizeBufferList
 */

import BufferBytes from "@codeeditorland/common/Target/Function/BufferBytes.js";

/** Normalizes one explicit buffer list (never synthesizes a buffer). */
export default function NormalizeBufferList(Value: unknown): Uint8Array[] {

	if (Value === null || Value === undefined) return [];

	if (Array.isArray(Value)) {
		if (
			Value.length > 0 &&
			Value.every((Each) => typeof Each === "number")
		) {
			return [Uint8Array.from(Value as number[])];
		}

		const Out: Uint8Array[] = [];

		for (const Each of Value) {
			const Bytes = BufferBytes(Each);

			if (Bytes) Out.push(Bytes);
		}

		return Out;
	}

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["buffers"] !== undefined) {
			return NormalizeBufferList(Record["buffers"]);
		}

		if (Record["transfer"] !== undefined) {
			return NormalizeBufferList(Record["transfer"]);
		}

		if (Record["arrayBuffers"] !== undefined) {
			return NormalizeBufferList(Record["arrayBuffers"]);
		}
	}

	const Single = BufferBytes(Value);

	return Single ? [Single] : [];
}
