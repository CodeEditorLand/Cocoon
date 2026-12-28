/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/EncodeBufferBase64.ts: base64-encodes one buffer-shaped value for JSON forwarding.
 *
 * @module Protocol/ReverseDefaults/Function/EncodeBufferBase64
 */

import BufferBytes from "@codeeditorland/common/Target/Function/BufferBytes.js";

import EncodeBytesBase64 from "@codeeditorland/common/Target/Function/EncodeBytesBase64.js";

/** Base64-encodes one buffer-shaped value for JSON forwarding. */
export default (Value: unknown): string | undefined => {

	const Bytes = BufferBytes(Value);

	return Bytes ? EncodeBytesBase64(Bytes) : undefined;
};
