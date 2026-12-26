/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/WatchParent.ts: polls parent liveness.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/WatchParent
 */

/** Polls parent liveness and calls `OnGone` once when the parent disappears. */
export default (
	ParentPid: number,

	IntervalMs: number = 1000,

	IsAlive: (Pid: number) => boolean = (Pid) => {
		try {
			process.kill(Pid, 0);

			return true;
		} catch {
			return false;
		}
	},

	OnGone: () => void = () => process.exit(0),
): (() => void) => {

	if (!Number.isInteger(ParentPid) || ParentPid <= 0) return () => {};

	let Stopped = false;

	const Timer = setInterval(() => {
		if (Stopped) return;

		if (!IsAlive(ParentPid)) {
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
