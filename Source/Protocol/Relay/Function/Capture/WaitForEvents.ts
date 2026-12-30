/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/WaitForEvents.ts: waits up to `TimeoutMs` for queued events and returns (and drains) them.
 *
 * @module Protocol/Relay/Function/Capture/WaitForEvents
 */

/** Wait up to `TimeoutMs` for queued events and return (and drain) them. */

import {
	ScheduleTimeout,
	SystemClock,
	type Clock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

export default (
	Events: any[],

	Waiters: Array<() => void>,

	TimeoutMs: number,

	Clock: Clock = SystemClock,
): Promise<any[]> => {

	if (Events.length > 0) {
		return Promise.resolve(Events.splice(0));
	}

	const Wait = Math.max(0, Math.min(TimeoutMs, 20000));

	if (Wait === 0) return Promise.resolve([]);

	return new Promise((Resolve) => {
		let Settled = false;

		let Timer: Timer | undefined;

		const Finish = () => {
			if (Settled) return;

			Settled = true;

			Timer?.Cancel();

			Resolve(Events.splice(0));
		};

		Timer = ScheduleTimeout(Clock, Finish, Wait);

		if (!Timer.IsActive()) Finish();

		Waiters.push(Finish);
	});
};
