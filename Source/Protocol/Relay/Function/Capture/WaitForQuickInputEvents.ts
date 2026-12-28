/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/WaitForQuickInputEvents.ts: waits up to `TimeoutMs` for queued quick-input events.
 *
 * @module Protocol/Relay/Function/Capture/WaitForQuickInputEvents
 */

import State from "../../Value/State.js";

import WaitForEvents from "./WaitForEvents.js";

/**
 * Wait up to `TimeoutMs` for queued quick-input events and return (and drain)
 * them. Resolves with an empty array on timeout so Sky can long-poll.
 */
export default (TimeoutMs: number): Promise<any[]> => {

	return WaitForEvents(
		State.QuickInputEvents,

		State.QuickInputWaiters,

		TimeoutMs,
	);
};
