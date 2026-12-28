/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/CreatePendingPromise.ts: creates one pending one-shot promise with a cancellation timeout.
 *
 * @module Protocol/Relay/Function/Queue/CreatePendingPromise
 */

/** Create one pending one-shot promise with a cancellation timeout. */

import {
	ScheduleTimeout,
	SystemClock,
	type Clock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

export default (
	Pending: Map<number, (Value: any) => void>,

	Key: number,

	Clock: Clock = SystemClock,
): Promise<any> => {

	return new Promise((Resolve) => {
		let Done = false;

		let Timer: Timer | undefined;

		const Finish = (Value: any) => {
			if (Done) return;

			Done = true;

			Timer?.Cancel();

			if (Pending.get(Key) === Finish) {
				Pending.delete(Key);
			}

			Resolve(Value);
		};

		Pending.set(Key, Finish);

		Timer = ScheduleTimeout(Clock, () => Finish(undefined), 120_000);

		if (!Timer.IsActive()) Finish(undefined);
	});
};
