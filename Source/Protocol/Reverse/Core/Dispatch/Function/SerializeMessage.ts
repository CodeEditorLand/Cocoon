/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/SerializeMessage.ts: SerializeMessage.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/SerializeMessage
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Serializes one webview message for `$onMessage`'s JSON argument. */

export default (Message: unknown): string => {

	try {
		const Text = JSON.stringify(Message);

		return Text === undefined ? "null" : Text;
	} catch {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			"Cocoon:Reverse:Message:Unserializable",
		);
	}
};
