/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/WatchParent.ts: polls parent liveness.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/WatchParent
 */

import {
	ScheduleInterval,
	SystemClock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

/** Polls parent liveness and calls `OnGone` once when the parent disappears. */
export default (
	ParentPID: number,

	IntervalMs: number = 1000,

	IsAlive: (PID: number) => boolean = (PID) => {
		try {
			process.kill(PID, 0);

			return true;
		} catch {
			return false;
		}
	},

	OnGone: () => void = () => process.exit(0),
): (() => void) => {

	if (!Number.isInteger(ParentPID) || ParentPID <= 0) return () => {};

	let Stopped = false;

	let Timer: Timer | undefined;

	Timer = ScheduleInterval(
		SystemClock,

		() => {
			if (Stopped) return;

			if (!IsAlive(ParentPID)) {
				Stopped = true;

				Timer?.Cancel();

				OnGone();
			}
		},

		IntervalMs,
	);

	Timer.Unreference();

	return () => {
		Stopped = true;

		Timer?.Cancel();
	};
};
