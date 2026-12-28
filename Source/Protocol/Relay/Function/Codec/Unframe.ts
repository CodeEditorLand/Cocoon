/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/Unframe.ts: extracts the first uncompressed message from a gRPC frame stream.
 *
 * @module Protocol/Relay/Function/Codec/Unframe
 */

import {
	gRPCFrameFlag,
	UnframeWithFlag,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Extracts the first uncompressed message from a gRPC frame stream. */
export default (Bytes: Buffer): Buffer | undefined => {

	const Message = UnframeWithFlag(Bytes);

	if (!Message) return undefined;

	if (Message.Flag !== gRPCFrameFlag.Message) {
		throw new Error("Relay:Frame:compressed_unsupported");
	}

	return Buffer.from(Message.Body);
};
