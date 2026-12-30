/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/SendToExtHost.ts: writes one frame to the registered ext-host sink.
 *
 * @module Protocol/Server/Function/ExtHost/SendToExtHost
 *
 * ## Contract
 *
 * - `SendToExtHost(Bytes)`: writes one renderer RPC frame to the attached
 *   ext-host sink when its RPC protocol is ready (`MarkExtHostReady`).
 * - Frames that arrive before the ext host is attached, or after attach but
 *   before the ext-host handshake reached RPC phase, are queued in arrival
 *   order and flushed by `MarkExtHostReady`. They are not written into the
 *   ext host's handshake phase (where they would be dropped or consumed as
 *   init data).
 * - Returns `true` when the frame was written or queued; `false` only when the
 *   pending queue is full (more than 8192 frames or 64 MiB), so the caller can
 *   report `Cocoon:Server:ExtHost:Unavailable` instead of growing without
 *   bound.
 * - Every renderer frame passes through `RouteRendererFrame`: a reply for a
 *   pending `AwaitRenderer` request is forwarded raw and settles the pending
 *   wait (suppressing Cocoon's duplicate reply); a duplicate reply for a
 *   request whose reply Cocoon owns is dropped; all other frames forward
 *   unchanged. The document readiness delta is inspected once per frame and
 *   shared between the queued and delivered observations.
 * - When the reply settles a coalesced SCM request, `RouteRendererFrame`
 *   returns one extra delivery per folded request ID (the same reply bytes
 *   with the request ID patched); this module writes each extra through the
 *   same bounded queue/writer and runs its pending-wait completion. Folded
 *   extras bypass the reverse-request filter because they are replies to
 *   ext-host-originated raw requests, not to Cocoon-owned requests. When a base
 *   or extra write fails, the affected pending waits are cancelled (including
 *   every remaining folded extra) instead of hanging until timeout.
 * - `WriteExtHostFrame(Bytes) -> boolean`: the shared raw writer/queue used by
 *   both `SendToExtHost` and the SCM coalescer's synthetic error replies; it
 *   does not run the reverse-request routing filter.
 */

import RouteRendererFrame from "../../../Reply/Function/RouteRendererFrame.js";

import SCMRelayState from "../../Value/SCMRelayState.js";

import State from "../../Value/State.js";

import {
	ConfirmDeliveredRelayedFrame,
	InspectRelayedDocumentFrame,
	NoteQueuedRelayedFrame,
} from "./DocumentRelayReadiness.js";

/** Maximum number of renderer frames held until the ext host is ready. */
const MaxPendingFrames = 8192;

/** Maximum number of renderer bytes held until the ext host is ready. */
const MaxPendingBytes = 64 * 1024 * 1024;

/** Writes or queues one raw frame; `false` only when the queue is full. */
export const WriteExtHostFrame = (Bytes: Uint8Array): boolean => {
	if (State.ExtHost && State.ExtHostReady) {
		State.ExtHost.Send(Bytes);

		return true;
	}

	if (
		State.PendingExtHostFrames.length >= MaxPendingFrames ||
		State.PendingExtHostBytes + Bytes.byteLength > MaxPendingBytes
	) {
		return false;
	}

	State.PendingExtHostFrames.push(Uint8Array.from(Bytes));

	State.PendingExtHostBytes += Bytes.byteLength;

	return true;
};

/** Writes or queues one renderer frame; `false` only when the queue is full. */
export default (Bytes: Uint8Array): boolean => {
	const Decision = RouteRendererFrame(Bytes);

	const Extras = Decision.Extras ?? [];

	if (Decision.Forward) {
		const Delta = InspectRelayedDocumentFrame(Bytes);

		NoteQueuedRelayedFrame(Bytes, Delta);

		let Written: boolean;

		try {
			Written = WriteExtHostFrame(Bytes);
		} catch (Failure: unknown) {
			Decision.Abort?.();

			for (const Extra of Extras) Extra.Abort();

			throw Failure;
		}

		if (!Written) {
			Decision.Abort?.();

			for (const Extra of Extras) Extra.Abort();

			return false;
		}

		if (State.ExtHost && State.ExtHostReady) {
			ConfirmDeliveredRelayedFrame(Bytes, Delta);
		}

		Decision.Complete?.();
	} else {
		Decision.Complete?.();
	}

	for (let Index = 0; Index < Extras.length; Index += 1) {
		const Extra = Extras[Index]!;

		let Written: boolean;

		try {
			Written = WriteExtHostFrame(Extra.Bytes);
		} catch (Failure: unknown) {
			for (let Rest = Index; Rest < Extras.length; Rest += 1) {
				Extras[Rest]!.Abort();
			}

			throw Failure;
		}

		if (!Written) {
			for (let Rest = Index; Rest < Extras.length; Rest += 1) {
				Extras[Rest]!.Abort();
			}

			return false;
		}

		SCMRelayState.FannedOutReplies += 1;

		Extra.Complete();
	}

	return true;
};
