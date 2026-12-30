/**
 * # Cocoon/Source/Protocol/Relay/Function/Codec/Frame.ts: wraps one message in the gRPC 5-byte length-prefixed frame.
 *
 * @module Protocol/Relay/Function/Codec/Frame
 */

import { Frame as FrameBytes } from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Wraps one message in the gRPC 5-byte length-prefixed frame. */
export default (Bytes: Buffer): Buffer => {

	return Buffer.from(FrameBytes(Bytes));
};
