/**
 * # Cocoon/Source/Protocol/Reply/Function/DecodeRendererReply.ts: turns one validated renderer reply frame into a typed envelope.
 *
 * @module Protocol/Reply/Function/DecodeRendererReply
 */

import {
	ErrorCode,
	SerializeError,
	type ErrorWire,
} from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";
import { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import type { ValidatedExtHostFrame } from "../../Validation/ValidatedExtHostFrame.js";
import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";
import {
	CreateReplyEnvelope,
	type ReplyEnvelope,
} from "../Interface/ReplyEnvelope.js";
import CreateReplyError from "./CreateReplyError.js";

const ExceptionEnvelope = (
	Pending: PendingRendererReply,

	Error: ErrorWire,
): ReplyEnvelope =>
	CreateReplyEnvelope({
		Error,

		Generation: Pending.Generation,

		Kind: "Exception",

		Method: Pending.Method,

		ReplySource: "StockRenderer",

		RequestID: Pending.RequestID,

		RequestOrigin: Origin.ExtHost,

		Route: Pending.Route.Body.Owner,

		Surface: Pending.Surface,
	});

/** Decodes one validated reply frame into the pending request's typed envelope. */
export default (
	Frame: ValidatedExtHostFrame,

	Pending: PendingRendererReply,
): ReplyEnvelope => {
	const Base = {
		Generation: Pending.Generation,

		Method: Pending.Method,

		ReplySource: "StockRenderer" as const,

		RequestID: Pending.RequestID,

		RequestOrigin: Origin.ExtHost,

		Route: Pending.Route.Body.Owner,

		Surface: Pending.Surface,
	};

	if (Frame.Body.Kind === "ReplyOKEmpty") {
		return CreateReplyEnvelope({
			...Base,
			Kind: "Result",
			Value: undefined,
		});
	}

	if (Frame.Body.Kind === "ReplyOKVSBuffer") {
		return CreateReplyEnvelope({
			...Base,
			Kind: "Result",
			Value: Frame.Body.Value,
		});
	}

	if (Frame.Body.Kind === "ReplyOKJSON") {
		return CreateReplyEnvelope({
			...Base,
			Kind: "Result",
			Value: Frame.Body.Value,
		});
	}

	if (Frame.Body.Kind === "ReplyOKJSONWithBuffers") {
		return CreateReplyEnvelope({
			...Base,
			Kind: "Result",
			Value: Frame.Body.Value,
		});
	}

	if (Frame.Body.Kind === "ReplyErrError") {
		return ExceptionEnvelope(
			Pending,

			SerializeError(Frame.Body.Value, ErrorCode.HandlerFailed),
		);
	}

	if (Frame.Body.Kind === "ReplyErrEmpty") {
		return ExceptionEnvelope(
			Pending,

			SerializeError(
				"Remote renderer error",

				ErrorCode.HandlerFailed,
			),
		);
	}

	return ExceptionEnvelope(
		Pending,

		SerializeError(
			CreateReplyError(
				ErrorCode.InvalidFrame,

				`Cocoon:ReplyRouting:UnexpectedRendererFrame:${Frame.Body.Kind}`,

				{
					Method: Pending.Method,

					RequestID: String(Pending.RequestID),

					Surface: Pending.Surface,
				},
			),

			ErrorCode.InvalidFrame,
		),
	);
};
