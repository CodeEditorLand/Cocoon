/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/WaitForTestEvents.ts: waits up to `TimeoutMs` for queued testing events.
 *
 * @module Protocol/Relay/Function/Capture/WaitForTestEvents
 */

import State from "../../Value/State.js";

import WaitForEvents from "./WaitForEvents.js";

/**
 * Wait up to `TimeoutMs` for queued testing events and return (and drain)
 * them. Resolves with an empty array on timeout so Sky can long-poll.
 */
export default (TimeoutMs: number): Promise<any[]> => {

	return WaitForEvents(State.TestEvents, State.TestEventWaiters, TimeoutMs);
};
