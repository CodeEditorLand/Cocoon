/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/PushEvent.ts: pushes one event into a bounded queue and wakes a pending poll.
 *
 * @module Protocol/Relay/Function/Capture/PushEvent
 */

import MaxQueuedEvents from "../../Value/MaxQueuedEvents.js";

/** Push one event into a bounded queue and wake a pending poll. */
export default (
	Events: any[],

	Waiters: Array<() => void>,

	Event: any,
): void => {

	if (Events.length >= MaxQueuedEvents) {
		Events.shift();
	}

	Events.push(Event);

	for (const Wake of Waiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}
};
