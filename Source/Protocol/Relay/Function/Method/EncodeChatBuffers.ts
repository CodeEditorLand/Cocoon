/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/EncodeChatBuffers.ts: encodes one chat argument into a JSON-safe tree.
 *
 * @module Protocol/Relay/Function/Method/EncodeChatBuffers
 */

import EncodeBufferBase64 from "../../../ReverseDefaults/Function/EncodeBufferBase64.js";

/**
 * Encodes one chat argument (`SerializableObjectWithBuffers` or plain value)
 * into a JSON-safe tree: every `VSBuffer`/`Uint8Array` becomes
 * `{ buffer: "<base64>" }` so binary data parts survive the JSON/gRPC
 * boundary between Cocoon and Mountain.
 */
export default function EncodeChatBuffers(Argument: any, Depth = 0): any {

	if (Argument === null || Argument === undefined || Depth > 24) {
		return Argument;
	}

	if (Argument instanceof Uint8Array) {
		return { buffer: EncodeBufferBase64(Argument) };
	}

	if (Array.isArray(Argument)) {
		return Argument.map((Each) => EncodeChatBuffers(Each, Depth + 1));
	}

	if (typeof Argument !== "object") return Argument;

	if (
		Argument.buffer instanceof Uint8Array &&
		typeof Argument.byteLength === "number"
	) {
		const Encoded = EncodeBufferBase64(Argument);

		if (Encoded !== undefined) return { buffer: Encoded };
	}

	if ("value" in Argument && Object.keys(Argument).length === 1) {
		return { value: EncodeChatBuffers(Argument.value, Depth + 1) };
	}

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Argument)) {
		Out[Key] = EncodeChatBuffers(Field, Depth + 1);
	}

	return Out;
}
