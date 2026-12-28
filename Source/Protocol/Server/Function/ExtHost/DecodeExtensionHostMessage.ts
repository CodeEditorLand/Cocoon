/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/DecodeExtensionHostMessage.ts: decodes the JSON payload of an `extensionHostMessage` notification.
 *
 * @module Protocol/Server/Function/ExtHost/DecodeExtensionHostMessage
 */

import {
	DecodeBoundaryJSON,
	ExpectArray,
	ExpectRecord,
} from "@codeeditorland/common/Target/Function/Boundary.js";

import {
	gRPCError,
	gRPCStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Decodes the JSON payload of an `extensionHostMessage` notification through the boundary runtime. */
export default (Parameter: string): Uint8Array => {

	const Decoded = DecodeBoundaryJSON(Parameter);

	if (!Decoded.Accept) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			"Cocoon:Server:ExtensionHostMessage:InvalidJSON",
		);
	}

	let Data: unknown[];

	try {
		const Fields = ExpectRecord(
			Decoded.Value,

			"ExtensionHostMessage",

			undefined,

			{ UnknownFields: "Keep" },
		);

		Data = ExpectArray(Fields["data"], "ExtensionHostMessage.data");
	} catch {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			"Cocoon:Server:ExtensionHostMessage:MissingData",
		);
	}

	return Uint8Array.from(Data, (Value: unknown) => Number(Value) & 0xff);
};
