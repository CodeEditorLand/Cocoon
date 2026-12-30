/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/Shared: one flow controller per Relay endpoint.
 *
 * @module Protocol/Relay/Function/Flow/Shared
 */

import SendRequest from "../Transport/SendRequest.js";

import CreateScheduler from "./CreateScheduler.js";

import Limits from "./Limits.js";

const Schedulers = new Map<string, ReturnType<typeof CreateScheduler>>();

/**
 * Return the process-wide flow controller for `URL`, creating it on first use.
 * All Relay calls to the same Mountain endpoint share one in-flight budget and
 * one bounded pending queue.
 */
export default (URL: string): ReturnType<typeof CreateScheduler> => {

	let Existing = Schedulers.get(URL);

	if (!Existing) {
		Existing = CreateScheduler(SendRequest, Limits);

		Schedulers.set(URL, Existing);
	}

	return Existing;
};
