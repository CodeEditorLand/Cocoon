/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/DecodeDropFileData.ts: revives one `$tree:resolveDropFileData` JSON reply into a real `VSBuffer`.
 *
 * @module Protocol/Relay/Function/Transport/DecodeDropFileData
 */

import DecodeBase64 from "@codeeditorland/common/Target/Function/DecodeBase64.js";

import LoadVSBufferClass from "./LoadVSBufferClass.js";

/**
 * Revive one `$tree:resolveDropFileData` JSON reply into a real `VSBuffer`.
 * Accepts `{ buffer: base64 }` (Sky's shape), `{ data: base64 }`, a bare
 * base64 string, a byte array, or a `{ buffer: number[] }` shape. Returns the
 * value unchanged when it is `null`/`undefined`; a non-empty value that cannot
 * be decoded or revived rejects explicitly (`Relay:DropFileData:*`) instead of
 * handing the ext host a broken raw JSON value.
 */
export default async (
	Value: unknown,

	VSBufferClass?: any,
): Promise<unknown> => {

	if (Value === null || Value === undefined) return Value;

	const Ctor = VSBufferClass ?? (await LoadVSBufferClass());

	if (!Ctor) {
		throw new Error("Relay:DropFileData:VSBufferUnavailable");
	}

	let Base64: string | undefined;

	let Bytes: Uint8Array | undefined;

	if (typeof Value === "string") {
		Base64 = Value;
	} else if (Array.isArray(Value)) {
		Bytes = Uint8Array.from(Value as number[]);
	} else if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		const Field =
			Record["buffer"] ??
			Record["data"] ??
			Record["base64"] ??
			Record["bytes"];

		if (typeof Field === "string") {
			Base64 = Field;
		} else if (Array.isArray(Field)) {
			Bytes = Uint8Array.from(Field as number[]);
		} else if (Field instanceof Uint8Array) {
			Bytes = Field;
		}
	}

	if (Base64 !== undefined && Bytes === undefined) {
		const Decoded = DecodeBase64(Base64);

		if (Decoded === undefined) {
			const HasCodec =
				typeof (globalThis as any).Buffer?.from === "function" ||
				typeof (globalThis as any).atob === "function";

			throw new Error(
				HasCodec
					? "Relay:DropFileData:DecodeFailed"
					: "Relay:DropFileData:Base64Unavailable",
			);
		}

		Bytes = Decoded;
	}

	if (!Bytes) {
		throw new Error("Relay:DropFileData:InvalidBuffer");
	}

	if (typeof Ctor.wrap === "function") return Ctor.wrap(Bytes);

	return new Ctor(Bytes);
};
