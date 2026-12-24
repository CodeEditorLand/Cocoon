/**
 * # Cocoon/Source/Protocol/Server/Function/Request/DispatchEnvelope.ts: dispatches one Envelope frame received on `OpenChannelFromMountain`.
 *
 * @module Protocol/Server/Function/Request/DispatchEnvelope
 */

import * as http2 from "node:http2";

import DecodeRequest from "../../../Relay/Function/Codec/DecodeRequest.js";

import EncodeResponse from "../../../Relay/Function/Codec/EncodeResponse.js";

import type DecodedRequest from "../../../Relay/Interface/DecodedRequest.js";

import State from "../../Value/State.js";

import DecodeEnvelope from "../Notification/DecodeEnvelope.js";

import DecodeNotification from "../Notification/DecodeNotification.js";

import MessageOf from "../Stream/MessageOf.js";

import StatusOf from "../Stream/StatusOf.js";

import RunCancellableRequest from "./RunCancellableRequest.js";

import SendEnvelope from "./SendEnvelope.js";

/** Dispatches one Envelope frame received on `OpenChannelFromMountain`. */
export default (async (
	Stream: http2.ServerHttp2Stream,

	Bytes: Buffer,
): Promise<void> => {
	const Envelope = DecodeEnvelope(Bytes);

	if (Envelope.Request) {
		let Request: DecodedRequest;

		try {
			Request = DecodeRequest(Envelope.Request);
		} catch (Failure: unknown) {
			console.error(
				"[cocoon] channel request decode failed:",

				MessageOf(Failure),
			);

			return;
		}

		let Result: Buffer = Buffer.alloc(0);

		let Remote: { Code: number; Message: string } | undefined;

		try {
			const Text = await RunCancellableRequest(
				Request.RequestIdentifier,

				(Token) =>
					State.HandleMountainRequest(
						Request.Method,

						Request.Parameter.toString("utf8"),

						Token,
					),
			);

			Result = Buffer.from(Text ?? "", "utf8");
		} catch (Failure: unknown) {
			Remote = {
				Code: StatusOf(Failure),

				Message: MessageOf(Failure),
			};
		}

		const Response = EncodeResponse(
			Request.RequestIdentifier,

			Result,

			Remote,
		);

		SendEnvelope(Stream, Response, Envelope.ChannelId);

		return;
	}

	if (Envelope.Notification) {
		try {
			const Notification = DecodeNotification(Envelope.Notification);

			await State.HandleMountainNotification(
				Notification.Method,

				Notification.Parameter.toString("utf8"),
			);
		} catch (Failure: unknown) {
			console.error(
				"[cocoon] channel notification failed:",

				MessageOf(Failure),
			);
		}
	}
});
