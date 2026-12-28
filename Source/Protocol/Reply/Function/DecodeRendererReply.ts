/**
 * # Cocoon/Source/Protocol/Reply/Function/DecodeRendererReply.ts: turns one validated renderer reply frame into a typed envelope.
 *
 * @module Protocol/Reply/Function/DecodeRendererReply
 */

import {
	SerializeError,
	type ErrorWire,
} from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import type { ValidatedExtHostFrame } from "../../Validation/ValidatedExtHostFrame.js";

import CreateReplyError from "./CreateReplyError.js";

import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";

import type { ReplyEnvelope } from "../Interface/ReplyEnvelope.js";

const ExceptionEnvelope = (
	Pending: PendingRendererReply,

	Error: ErrorWire,
): ReplyEnvelope => ({
	Error,

	Generation: Pending.Generation,

	Kind: "Exception",

	Method: Pending.Method,

	ReplySource: "StockRenderer",

	RequestID: Pending.RequestID,

	RequestOrigin: Origin.ExtHost,

	Route: Pending.Route.Owner,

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

		Route: Pending.Route.Owner,

		Surface: Pending.Surface,
	};

	if (Frame.Kind === "ReplyOKEmpty") {
		return { ...Base, Kind: "Result", Value: undefined };
	}

	if (Frame.Kind === "ReplyOKVSBuffer") {
		return { ...Base, Kind: "Result", Value: Frame.Value };
	}

	if (Frame.Kind === "ReplyOKJSON") {
		return { ...Base, Kind: "Result", Value: Frame.Value };
	}

	if (Frame.Kind === "ReplyOKJSONWithBuffers") {
		return { ...Base, Kind: "Result", Value: Frame.Value };
	}

	if (Frame.Kind === "ReplyErrError") {
		return ExceptionEnvelope(
			Pending,

			SerializeError(Frame.Value, "common.rpc.handler-failed"),
		);
	}

	if (Frame.Kind === "ReplyErrEmpty") {
		return ExceptionEnvelope(
			Pending,

			SerializeError(
				"Remote renderer error",

				"common.rpc.handler-failed",
			),
		);
	}

	return ExceptionEnvelope(
		Pending,

		SerializeError(
			CreateReplyError(
				"common.transport.invalid-frame",

				`Cocoon:ReplyRouting:UnexpectedRendererFrame:${Frame.Kind}`,

				{
					Method: Pending.Method,

					RequestID: String(Pending.RequestID),

					Surface: Pending.Surface,
				},
			),

			"common.transport.invalid-frame",
		),
	);
};
