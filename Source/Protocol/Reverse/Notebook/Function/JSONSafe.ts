/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/JSONSafe.ts: JSONSafe.
 *
 * @module Protocol/Reverse/Notebook/Function/JSONSafe
 */

import EncodeBytesBase64 from "@codeeditorland/common/Target/Function/EncodeBytesBase64.js";

import EncodeBufferReply from "../../FileSystem/Buffer/Function/EncodeBufferReply.js";

/** Converts a reply containing `VSBuffer` instances into JSON-safe records. */

const Fn = (Value: any, Depth = 0): any => {

	if (Value === null || Value === undefined) return Value;

	if (typeof Value !== "object") return Value;

	if (Value instanceof Uint8Array) {
		return { buffer: EncodeBytesBase64(Value) };
	}

	if (
		Value.buffer instanceof Uint8Array &&
		typeof Value.byteLength === "number"
	) {
		return EncodeBufferReply(Value);
	}

	if (Array.isArray(Value)) {
		return Value.map((Each) => Fn(Each, Depth + 1));
	}

	if (Depth > 24) return Value;

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Value)) {
		Out[Key] = Fn(Field, Depth + 1);
	}

	return Out;
};

export default Fn;
