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
 * - A coalesced SCM base request ID may carry folded ext-host request IDs
 *   (`ReplyState.Folded`). One renderer reply for the base settles every
 *   folded pending wait with the same decoded envelope and returns one extra
 *   delivery per folded ID (same reply bytes, request ID patched), so each
 *   ext-host request receives its own reply and Cocoon's duplicate replies are
 *   suppressed for every folded ID. Folded waits are settled only once, a
 *   stale-generation folded wait is cancelled like its base, and an invalid
 *   renderer reply cancels folded waits with the same InvalidFrame failure.
 * - A renderer Reply for a request ID whose reply Cocoon owns (Mountain,
 *   StockRenderer void, legacy Split, or a timed-out/cancelled wait) is a
 *   duplicate and is dropped.
 * - A renderer Acknowledged frame for a request Cocoon already acknowledged
 *   is dropped so the ext host's unacknowledged counter is decremented once.
 * - Unknown reply frames and all non-reply frames are forwarded unchanged.
 */

import {
	ErrorCode,
	SerializeError,
	type ErrorWire,
} from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import { PatchExtHostFrameRequestID } from "../../Validation/EncodeExtHostFrame.js";

import type { ValidatedExtHostFrame } from "../../Validation/ValidatedExtHostFrame.js";

import ValidateExtHostFrame from "../../Validation/ValidateExtHostFrame.js";

import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";

import {
	CreateReplyEnvelope,
	type ReplyEnvelope,
} from "../Interface/ReplyEnvelope.js";

import ReplyState from "../Value/ReplyState.js";

import CreateReplyError from "./CreateReplyError.js";

import DecodeRendererReply from "./DecodeRendererReply.js";

import ReadExtHostFrameHeader from "./ReadExtHostFrameHeader.js";

/** One folded-request delivery derived from the base renderer reply. */
export interface RendererFrameExtra {
	/** Reply bytes with the folded request ID patched into the header. */
	readonly Bytes: Uint8Array;

	/** Runs after the extra frame was written/queued to settle its pending wait. */
	readonly Complete: () => void;

	/** Runs when the extra frame could not be delivered; rejects its pending wait. */
	readonly Abort: () => void;
}

/** Delivery decision for one renderer frame. */
export interface RendererFrameDecision {
	readonly Forward: boolean;

	readonly Consumed: "None" | "Pending" | "Duplicate" | "Stale" | "Invalid";

	/** Runs after the raw frame was written/queued to settle the pending wait. */
	readonly Complete?: () => void;

	/** Runs when the raw frame could not be delivered; rejects the pending wait without suppressing Cocoon's error reply. */
	readonly Abort?: () => void;

	/** Additional reply frames for ext-host requests folded into the base one. */
	readonly Extras?: readonly RendererFrameExtra[];
}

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

const StaleError = (Pending: PendingRendererReply): Error =>
	CreateReplyError(
		ErrorCode.Unavailable,

		`Cocoon:ReplyRouting:StaleGeneration:${Pending.Surface}/${Pending.Method}`,

		{
			Method: Pending.Method,

			RequestID: String(Pending.RequestID),

			Surface: Pending.Surface,
		},

		"Unavailable",
	);

const UndeliverableError = (Pending: PendingRendererReply): Error =>
	CreateReplyError(
		ErrorCode.Unavailable,

		`Cocoon:ReplyRouting:RendererReplyUndeliverable:${Pending.Surface}/${Pending.Method}`,

		{
			Method: Pending.Method,

			RequestID: String(Pending.RequestID),

			Surface: Pending.Surface,
		},

		"Unavailable",
	);

const InvalidReplyError = (Pending: PendingRendererReply): ErrorWire =>
	SerializeError(
		CreateReplyError(
			ErrorCode.InvalidFrame,

			`Cocoon:ReplyRouting:InvalidRendererReply:${Pending.Surface}/${Pending.Method}`,

			{
				Method: Pending.Method,

				RequestID: String(Pending.RequestID),

				Surface: Pending.Surface,
			},
		),

		ErrorCode.InvalidFrame,
	);

const InvalidFoldedError = (Pending: PendingRendererReply): Error =>
	CreateReplyError(
		ErrorCode.InvalidFrame,

		`Cocoon:ReplyRouting:InvalidRendererReply:${Pending.Surface}/${Pending.Method}`,

		{
			Method: Pending.Method,

			RequestID: String(Pending.RequestID),

			Surface: Pending.Surface,
		},

		"InvalidFrame",
	);

const TakeFoldedIDs = (BaseRequestID: number): number[] => {
	const Folded = ReplyState.Folded.get(BaseRequestID);

	if (Folded) ReplyState.Folded.delete(BaseRequestID);

	return Folded ?? [];
};

/** Cancels every still-pending folded wait for an invalid or stale base reply. */
const CancelFoldedPending = (
	FoldedIDs: readonly number[],

	MakeError: (Pending: PendingRendererReply) => Error,
): void => {
	for (const FoldedID of FoldedIDs) {
		const FoldedPending = ReplyState.Pending.get(FoldedID);

		if (!FoldedPending) continue;

		ReplyState.Pending.delete(FoldedID);

		FoldedPending.Cancel(
			FoldedPending.Generation !== ReplyState.Generation
				? StaleError(FoldedPending)
				: MakeError(FoldedPending),
		);
	}
};

/** Builds one patched reply delivery per folded pending wait for a valid reply. */
const BuildFoldedExtras = (
	Bytes: Uint8Array,

	FoldedIDs: readonly number[],

	Frame: ValidatedExtHostFrame,
): RendererFrameExtra[] => {
	const Extras: RendererFrameExtra[] = [];

	for (const FoldedID of FoldedIDs) {
		const FoldedPending = ReplyState.Pending.get(FoldedID);

		if (!FoldedPending) continue;

		ReplyState.Pending.delete(FoldedID);

		if (FoldedPending.Generation !== ReplyState.Generation) {
			FoldedPending.Cancel(StaleError(FoldedPending));

			continue;
		}

		ReplyState.Forwarded.add(FoldedID);

		const FoldedEnvelope = DecodeRendererReply(Frame, FoldedPending);

		Extras.push({
			Abort: () => {
				ReplyState.Forwarded.delete(FoldedID);

				FoldedPending.Cancel(UndeliverableError(FoldedPending));
			},

			Bytes: PatchExtHostFrameRequestID(Bytes, FoldedID),

			Complete: () => FoldedPending.Settle(FoldedEnvelope),
		});
	}

	return Extras;
};

/** Routes one renderer-to-ext-host frame through the pending/duplicate policy. */
export default (Bytes: Uint8Array): RendererFrameDecision => {
	const Header = ReadExtHostFrameHeader(Bytes);

	if (!Header) {
		return { Consumed: "None", Forward: true };
	}

	if (Header.Body.Type === 5) {
		if (ReplyState.Owned.has(Header.Body.RequestID)) {
			return { Consumed: "Duplicate", Forward: false };
		}

		return { Consumed: "None", Forward: true };
	}

	if (Header.Body.Type < 7 || Header.Body.Type > 12) {
		return { Consumed: "None", Forward: true };
	}

	const FoldedIDs = TakeFoldedIDs(Header.Body.RequestID);

	const Pending = ReplyState.Pending.get(Header.Body.RequestID);

	if (Pending) {
		if (Pending.Generation !== ReplyState.Generation) {
			ReplyState.Pending.delete(Header.Body.RequestID);

			Pending.Cancel(StaleError(Pending));

			CancelFoldedPending(FoldedIDs, StaleError);

			return { Consumed: "Stale", Forward: false };
		}

		ReplyState.Pending.delete(Header.Body.RequestID);

		ReplyState.Forwarded.add(Header.Body.RequestID);

		const Validated = ValidateExtHostFrame(Bytes);

		if (!Validated.Accept) {
			const Error = InvalidReplyError(Pending);

			ReplyState.Forwarded.delete(Header.Body.RequestID);

			return {
				Complete: () => {
					Pending.Settle(ExceptionEnvelope(Pending, Error));

					CancelFoldedPending(FoldedIDs, InvalidFoldedError);
				},

				Consumed: "Invalid",

				Forward: false,
			};
		}

		const Envelope = DecodeRendererReply(Validated.Frame, Pending);

		const Extras = BuildFoldedExtras(Bytes, FoldedIDs, Validated.Frame);

		return {
			Abort: () => {
				ReplyState.Forwarded.delete(Header.Body.RequestID);

				Pending.Cancel(UndeliverableError(Pending));
			},

			Complete: () => Pending.Settle(Envelope),

			Consumed: "Pending",

			...(Extras.length > 0 ? { Extras } : {}),

			Forward: true,
		};
	}

	if (ReplyState.Owned.has(Header.Body.RequestID)) {
		if (FoldedIDs.length === 0) {
			return { Consumed: "Duplicate", Forward: false };
		}

		const Validated = ValidateExtHostFrame(Bytes);

		let Extras: RendererFrameExtra[] = [];

		if (Validated.Accept) {
			Extras = BuildFoldedExtras(Bytes, FoldedIDs, Validated.Frame);
		} else {
			CancelFoldedPending(FoldedIDs, InvalidFoldedError);
		}

		return {
			Consumed: "Duplicate",

			...(Extras.length > 0 ? { Extras } : {}),

			Forward: false,
		};
	}

	const Validated = ValidateExtHostFrame(Bytes);

	let Extras: RendererFrameExtra[] = [];

	if (Validated.Accept) {
		Extras = BuildFoldedExtras(Bytes, FoldedIDs, Validated.Frame);
	} else {
		CancelFoldedPending(FoldedIDs, InvalidFoldedError);
	}

	return {
		Consumed: "None",

		...(Extras.length > 0 ? { Extras } : {}),

		Forward: true,
	};
};
