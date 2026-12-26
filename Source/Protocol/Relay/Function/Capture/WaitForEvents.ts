/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/WaitForEvents.ts: waits up to `TimeoutMs` for queued events and returns (and drains) them.
 *
 * @module Protocol/Relay/Function/Capture/WaitForEvents
 */

/** Wait up to `TimeoutMs` for queued events and return (and drain) them. */
export default (
	Events: any[],

	Waiters: Array<() => void>,

	TimeoutMs: number,
): Promise<any[]> => {

	if (Events.length > 0) {
		return Promise.resolve(Events.splice(0));
	}

	const Wait = Math.max(0, Math.min(TimeoutMs, 20000));

	if (Wait === 0) return Promise.resolve([]);

	return new Promise((Resolve) => {
		let Settled = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = () => {
			if (Settled) return;

			Settled = true;

			if (Timer !== undefined) clearTimeout(Timer);

			Resolve(Events.splice(0));
		};

		Timer = setTimeout(Finish, Wait);

		Waiters.push(Finish);
	});
};
