/**
 * # Cocoon/Source/Protocol/Server/Function/Request/HandleSendNotification.ts: handles `SendMountainNotification` (unary GenericNotification).
 *
 * @module Protocol/Server/Function/Request/HandleSendNotification
 */

import * as http2 from "node:http2";

import {
	GrpcError,
	GrpcStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

import Unframe from "../../../Relay/Function/Codec/Unframe.js";

import type DecodedNotification from "../../Interface/DecodedNotification.js";

import State from "../../Value/State.js";

import DecodeNotification from "../Notification/DecodeNotification.js";

import ReadBody from "../Stream/ReadBody.js";

import MessageOf from "../Stream/MessageOf.js";

import SendTrailersOnly from "../Stream/SendTrailersOnly.js";

import SendUnary from "../Stream/SendUnary.js";

import StatusOf from "../Stream/StatusOf.js";

/** Handles `SendMountainNotification` (unary GenericNotification). */
export default (async (Stream: http2.ServerHttp2Stream): Promise<void> => {
	let Decoded: DecodedNotification;

	try {
		const Body = await ReadBody(Stream);

		const Message = Unframe(Body);

		if (!Message) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				"Cocoon:Server:EmptyNotification",
			);
		}

		Decoded = DecodeNotification(Message);
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));

		return;
	}

	try {
		await State.HandleMountainNotification(
			Decoded.Method,

			Decoded.Parameter.toString("utf8"),
		);

		SendUnary(Stream, Buffer.alloc(0));
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));
	}
});
