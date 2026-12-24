/**
 * # Cocoon/Source/Protocol/Server/Function/Request/HandleCancelOperation.ts: handles `CancelOperation`.
 *
 * @module Protocol/Server/Function/Request/HandleCancelOperation
 */

import * as http2 from "node:http2";

import Unframe from "../../../Relay/Function/Codec/Unframe.js";

import State from "../../Value/State.js";

import DecodeCancelOperation from "../Notification/DecodeCancelOperation.js";

import ReadBody from "../Stream/ReadBody.js";

import MessageOf from "../Stream/MessageOf.js";

import SendTrailersOnly from "../Stream/SendTrailersOnly.js";

import SendUnary from "../Stream/SendUnary.js";

import StatusOf from "../Stream/StatusOf.js";

/** Handles `CancelOperation` (unary CancelOperationRequest -> Empty). */
export default (async (Stream: http2.ServerHttp2Stream): Promise<void> => {
	try {
		const Body = await ReadBody(Stream);

		const Message = Unframe(Body);

		if (Message && Message.length > 0) {
			const Decoded = DecodeCancelOperation(Message);

			const Cancel = State.PendingRequests.get(
				Decoded.RequestIdentifierToCancel,
			);

			if (Cancel) {
				State.PendingRequests.delete(
					Decoded.RequestIdentifierToCancel,
				);

				Cancel(
					`Cocoon:Server:Canceled:${Decoded.RequestIdentifierToCancel}`,
				);
			}
		}

		SendUnary(Stream, Buffer.alloc(0));
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));
	}
});
