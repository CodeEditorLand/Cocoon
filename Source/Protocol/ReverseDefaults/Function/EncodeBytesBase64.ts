/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/EncodeBytesBase64.ts: base64-encodes bytes.
 *
 * @module Protocol/ReverseDefaults/Function/EncodeBytesBase64
 */

/** Base64-encodes bytes (`Buffer` when available, else `btoa`). */
export default (Bytes: Uint8Array): string => {

	const NodeBuffer = (globalThis as any).Buffer;

	if (NodeBuffer?.from) {
		return NodeBuffer.from(
			Bytes.buffer,

			Bytes.byteOffset,

			Bytes.byteLength,
		).toString("base64");
	}

	if (typeof btoa === "function") {
		let Binary = "";

		const Chunk = 0x2000;

		for (let Offset = 0; Offset < Bytes.length; Offset += Chunk) {
			const Part = Bytes.subarray(Offset, Offset + Chunk);

			for (let Index = 0; Index < Part.length; Index += 1) {
				Binary += String.fromCharCode(Part[Index]!);
			}
		}

		return btoa(Binary);
	}

	throw new Error("Cocoon:Buffers:Base64Unavailable");
};
