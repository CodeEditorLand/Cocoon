/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/WatchParent.ts: polls parent liveness.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/WatchParent
 */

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

	const Timer = setInterval(() => {
		if (Stopped) return;

		if (!IsAlive(ParentPID)) {
			Stopped = true;

			clearInterval(Timer);

			OnGone();
		}
	}, IntervalMs);

	Timer.unref?.();

	return () => {
		Stopped = true;

		clearInterval(Timer);
	};
};
