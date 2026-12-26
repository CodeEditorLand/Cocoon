/**
 * # Cocoon/Source/Protocol/Server/Function/Request/HandleProcessRequest.ts: handles `ProcessMountainRequest` (unary GenericRequest).
 *
 * @module Protocol/Server/Function/Request/HandleProcessRequest
 */

import * as http2 from "node:http2";

import {
	gRPCError,
	gRPCStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

import DecodeRequest from "../../../Relay/Function/Codec/DecodeRequest.js";

import EncodeResponse from "../../../Relay/Function/Codec/EncodeResponse.js";

import Unframe from "../../../Relay/Function/Codec/Unframe.js";

import type DecodedRequest from "../../../Relay/Interface/DecodedRequest.js";

import State from "../../Value/State.js";

import ReadBody from "../Stream/ReadBody.js";

import MessageOf from "../Stream/MessageOf.js";

import SendTrailersOnly from "../Stream/SendTrailersOnly.js";

import SendUnary from "../Stream/SendUnary.js";

import StatusOf from "../Stream/StatusOf.js";

import RunCancellableRequest from "./RunCancellableRequest.js";

/** Handles `ProcessMountainRequest` (unary GenericRequest). */
export default async (Stream: http2.ServerHttp2Stream): Promise<void> => {

	let Decoded: DecodedRequest;

	try {
		const Message = Unframe(await ReadBody(Stream));

		if (!Message) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				"Cocoon:Server:EmptyRequest",
			);
		}

		Decoded = DecodeRequest(Message);
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));

		return;
	}

	try {
		const Result = await RunCancellableRequest(
			Decoded.RequestIdentifier,

			(Token) =>
				State.HandleMountainRequest(
					Decoded.Method,

					Decoded.Parameter.toString("utf8"),

					Token,
				),
		);

		SendUnary(
			Stream,

			EncodeResponse(
				Decoded.RequestIdentifier,

				Buffer.from(Result ?? "", "utf8"),
			),
		);
	} catch (Failure: unknown) {
		const Status = StatusOf(Failure);

		const Message = MessageOf(Failure);

		SendUnary(
			Stream,

			EncodeResponse(
				Decoded.RequestIdentifier,

				Buffer.alloc(0),

				{ Code: Status, Message },
			),

			Status,

			Message,
		);
	}
};
