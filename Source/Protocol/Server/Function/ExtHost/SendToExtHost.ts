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
 */

import State from "../../Value/State.js";

import {
	ConfirmDeliveredRelayedFrame,
	NoteQueuedRelayedFrame,
} from "./DocumentRelayReadiness.js";

/** Maximum number of renderer frames held until the ext host is ready. */
const MaxPendingFrames = 8192;

/** Maximum number of renderer bytes held until the ext host is ready. */
const MaxPendingBytes = 64 * 1024 * 1024;

/** Writes or queues one renderer frame; `false` only when the queue is full. */
export default (Bytes: Uint8Array): boolean => {
	NoteQueuedRelayedFrame(Bytes);

	if (State.ExtHost && State.ExtHostReady) {
		State.ExtHost.Send(Bytes);

		ConfirmDeliveredRelayedFrame(Bytes);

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
