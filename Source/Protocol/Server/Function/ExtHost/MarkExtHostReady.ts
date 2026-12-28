/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/MarkExtHostReady.ts: flushes queued renderer frames once the ext-host RPC handshake completed.
 *
 * @module Protocol/Server/Function/ExtHost/MarkExtHostReady
 *
 * ## Contract
 *
 * - `MarkExtHostReady()`: marks the attached ext-host sink ready for renderer
 *   RPC frames and writes every frame queued by `SendToExtHost` while the ext
 *   host was detached or still handshaking, in arrival order.
 * - A no-op when no sink is attached.
 */

import State from "../../Value/State.js";

import { ConfirmDeliveredRelayedFrame } from "./DocumentRelayReadiness.js";

/** Marks the ext-host RPC protocol ready and flushes queued frames in order. */
export default (): void => {

	if (!State.ExtHost) return;

	const Sink = State.ExtHost;

	const Pending = State.PendingExtHostFrames;

	State.PendingExtHostFrames = [];

	State.PendingExtHostBytes = 0;

	State.ExtHostReady = true;

	for (const Frame of Pending) {
		try {
			Sink.Send(Frame);

			ConfirmDeliveredRelayedFrame(Frame);
		} catch (Error) {
			console.error(
				"[cocoon] failed to flush queued ext-host frame:",

				Error,
			);

			break;
		}
	}
};
