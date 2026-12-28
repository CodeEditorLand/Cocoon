/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/DecodeBase64Bytes.ts: DecodeBase64Bytes.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/DecodeBase64Bytes
 */

import DecodeBase64 from "@codeeditorland/common/Target/Function/DecodeBase64.js";

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Decodes a base64 (or byte-array) content field into bytes. */

export default (Value: any, Method: string): Uint8Array => {

	if (typeof Value === "string") {
		const Decoded = DecodeBase64(Value);

		if (Decoded) return Decoded;
	}

	if (Array.isArray(Value)) {
		return Uint8Array.from(Value.map((Each: any) => Number(Each) & 0xff));
	}

	if (Value && typeof Value === "object") {
		const Raw = Value.buffer ?? Value.data ?? Value.bytes;

		if (typeof Raw === "string") {
			const Decoded = DecodeBase64(Raw);

			if (Decoded) return Decoded;
		}

		if (Array.isArray(Raw)) {
			return Uint8Array.from(Raw.map((Each: any) => Number(Each) & 0xff));
		}

		if (Raw instanceof Uint8Array) {
			return Raw;
		}
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingContent:${Method}`,
	);
};
