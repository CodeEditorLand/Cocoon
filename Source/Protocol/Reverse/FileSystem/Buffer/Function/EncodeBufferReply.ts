/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/EncodeBufferReply.ts: EncodeBufferReply.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/EncodeBufferReply
 */

import EncodeBytesBase64 from "@codeeditorland/common/Target/Function/EncodeBytesBase64.js";

/** Encodes an ext-host `VSBuffer` / byte reply as `{ buffer: "<base64>" }`. */

export default (Result: any): { buffer: string } => {

	let Bytes: Uint8Array | undefined;

	if (Result instanceof Uint8Array) {
		Bytes = Result;
	} else if (Result && typeof Result === "object") {
		const Raw = Result.buffer ?? Result.data;

		if (Raw instanceof Uint8Array) {
			Bytes = Raw;
		} else if (Array.isArray(Raw)) {
			Bytes = Uint8Array.from(Raw);
		} else if (typeof Raw === "string") {
			return { buffer: Raw };
		}
	} else if (typeof Result === "string") {
		return { buffer: Result };
	}

	return {
		buffer: Bytes ? EncodeBytesBase64(Bytes) : "",
	};
};
