/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/DecodeExtensionHostMessage.ts: decodes the JSON payload of an `extensionHostMessage` notification.
 *
 * @module Protocol/Server/Function/ExtHost/DecodeExtensionHostMessage
 */

import {
	GrpcError,
	GrpcStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Decodes the JSON payload of an `extensionHostMessage` notification. */
export default (Parameter: string): Uint8Array => {
	let Payload: any;

	try {
		Payload = JSON.parse(Parameter);
	} catch {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Server:ExtensionHostMessage:InvalidJson",
		);
	}

	const Data = Payload?.data;

	if (!Array.isArray(Data)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Server:ExtensionHostMessage:MissingData",
		);
	}

	return Uint8Array.from(Data, (Value: unknown) => Number(Value) & 0xff);
};
