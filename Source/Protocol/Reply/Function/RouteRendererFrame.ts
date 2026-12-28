/**
 * # Cocoon/Source/Protocol/Reply/Function/RouteRendererFrame.ts: decides how one renderer-to-ext-host frame is delivered.
 *
 * @module Protocol/Reply/Function/RouteRendererFrame
 *
 * ## Contract
 *
 * - A renderer Reply (types 7-12) matching a pending `AwaitRenderer` request is
 *   forwarded raw to the ext host (preserving exact buffer/error wire shape),
 *   and its typed envelope settles the pending wait after delivery. Cocoon's
 *   RPCProtocol reply for the same request ID is then suppressed so only the
 *   renderer reply settles the ext host.
 * - A renderer Reply for a request ID whose reply Cocoon owns (Mountain,
 *   StockRenderer void, legacy Split, or a timed-out/cancelled wait) is a
 *   duplicate and is dropped.
 * - A renderer Acknowledged frame for a request Cocoon already acknowledged
 *   is dropped so the ext host's unacknowledged counter is decremented once.
 * - Unknown reply frames and all non-reply frames are forwarded unchanged.
 */

import {
	SerializeError,
	type ErrorWire,
} from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import ValidateExtHostFrame from "../../Validation/ValidateExtHostFrame.js";

import CreateReplyError from "./CreateReplyError.js";

import DecodeRendererReply from "./DecodeRendererReply.js";

import ReadExtHostFrameHeader from "./ReadExtHostFrameHeader.js";

import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";

import type { ReplyEnvelope } from "../Interface/ReplyEnvelope.js";

import ReplyState from "../Value/ReplyState.js";

/** Delivery decision for one renderer frame. */
export interface RendererFrameDecision {
	readonly Forward: boolean;

	readonly Consumed: "None" | "Pending" | "Duplicate" | "Stale" | "Invalid";

	/** Runs after the raw frame was written/queued to settle the pending wait. */
	readonly Complete?: () => void;

	/** Runs when the raw frame could not be delivered; rejects the pending wait without suppressing Cocoon's error reply. */
	readonly Abort?: () => void;
}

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

/** Routes one renderer-to-ext-host frame through the pending/duplicate policy. */
export default (Bytes: Uint8Array): RendererFrameDecision => {
	const Header = ReadExtHostFrameHeader(Bytes);

	if (!Header) {
		return { Consumed: "None", Forward: true };
	}

	if (Header.Type === 5) {
		if (ReplyState.Owned.has(Header.RequestID)) {
			return { Consumed: "Duplicate", Forward: false };
		}

		return { Consumed: "None", Forward: true };
	}

	if (Header.Type < 7 || Header.Type > 12) {
		return { Consumed: "None", Forward: true };
	}

	const Pending = ReplyState.Pending.get(Header.RequestID);

	if (Pending) {
		if (Pending.Generation !== ReplyState.Generation) {
			Pending.Cancel(
				CreateReplyError(
					"common.transport.unavailable",

					`Cocoon:ReplyRouting:StaleGeneration:${Pending.Surface}/${Pending.Method}`,

					{
						Method: Pending.Method,

						RequestID: String(Header.RequestID),

						Surface: Pending.Surface,
					},

					"Unavailable",
				),
			);

			return { Consumed: "Stale", Forward: false };
		}

		ReplyState.Pending.delete(Header.RequestID);

		ReplyState.Forwarded.add(Header.RequestID);

		const Validated = ValidateExtHostFrame(Bytes);

		if (!Validated.Accept) {
			const Error = SerializeError(
				CreateReplyError(
					"common.transport.invalid-frame",

					`Cocoon:ReplyRouting:InvalidRendererReply:${Pending.Surface}/${Pending.Method}`,

					{
						Method: Pending.Method,

						RequestID: String(Header.RequestID),

						Surface: Pending.Surface,
					},
				),

				"common.transport.invalid-frame",
			);

			ReplyState.Forwarded.delete(Header.RequestID);

			return {
				Complete: () =>
					Pending.Settle(ExceptionEnvelope(Pending, Error)),

				Consumed: "Invalid",

				Forward: false,
			};
		}

		const Envelope = DecodeRendererReply(Validated.Frame, Pending);

		return {
			Abort: () => {
				ReplyState.Forwarded.delete(Header.RequestID);

				Pending.Cancel(
					CreateReplyError(
						"common.transport.unavailable",

						`Cocoon:ReplyRouting:RendererReplyUndeliverable:${Pending.Surface}/${Pending.Method}`,

						{
							Method: Pending.Method,

							RequestID: String(Header.RequestID),

							Surface: Pending.Surface,
						},

						"Unavailable",
					),
				);
			},

			Complete: () => Pending.Settle(Envelope),

			Consumed: "Pending",

			Forward: true,
		};
	}

	if (ReplyState.Owned.has(Header.RequestID)) {
		return { Consumed: "Duplicate", Forward: false };
	}

	return { Consumed: "None", Forward: true };
};
