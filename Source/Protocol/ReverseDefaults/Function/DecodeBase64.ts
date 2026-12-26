/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/DecodeBase64.ts: decodes one base64 string into bytes.
 *
 * @module Protocol/ReverseDefaults/Function/DecodeBase64
 */

/** Decodes one base64 string into bytes (`undefined` when unsupported). */
export default (Base64: string): Uint8Array | undefined => {

	const NodeBuffer = (globalThis as any).Buffer;

	if (NodeBuffer?.from) {
		return new Uint8Array(NodeBuffer.from(Base64, "base64"));
	}

	if (typeof atob === "function") {
		try {
			const Binary = atob(Base64);

			const Decoded = new Uint8Array(Binary.length);

			for (let Index = 0; Index < Binary.length; Index += 1) {
				Decoded[Index] = Binary.charCodeAt(Index);
			}

			return Decoded;
		} catch {
			return undefined;
		}
	}

	return undefined;
};
