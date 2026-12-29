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
 */

import RouteRendererFrame from "../../../Reply/Function/RouteRendererFrame.js";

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

/** Writes or queues one renderer frame; `false` only when the queue is full. */
export default (Bytes: Uint8Array): boolean => {
	const Decision = RouteRendererFrame(Bytes);

	if (!Decision.Forward) {
		Decision.Complete?.();

		return true;
	}

	const Delta = InspectRelayedDocumentFrame(Bytes);

	NoteQueuedRelayedFrame(Bytes, Delta);

	if (State.ExtHost && State.ExtHostReady) {
		try {
			State.ExtHost.Send(Bytes);
		} catch (Failure: unknown) {
			Decision.Abort?.();

			throw Failure;
		}

		ConfirmDeliveredRelayedFrame(Bytes, Delta);

		Decision.Complete?.();

		return true;
	}

	if (
		State.PendingExtHostFrames.length >= MaxPendingFrames ||
		State.PendingExtHostBytes + Bytes.byteLength > MaxPendingBytes
	) {
		Decision.Abort?.();

		return false;
	}

	State.PendingExtHostFrames.push(Uint8Array.from(Bytes));

	State.PendingExtHostBytes += Bytes.byteLength;

	Decision.Complete?.();

	return true;
};
