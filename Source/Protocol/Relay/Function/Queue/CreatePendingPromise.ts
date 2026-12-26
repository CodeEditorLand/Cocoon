/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/CreatePendingPromise.ts: creates one pending one-shot promise with a cancellation timeout.
 *
 * @module Protocol/Relay/Function/Queue/CreatePendingPromise
 */

/** Create one pending one-shot promise with a cancellation timeout. */
export default (
	Pending: Map<number, (Value: any) => void>,

	Key: number,
): Promise<any> => {

	return new Promise((Resolve) => {
		let Done = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = (Value: any) => {
			if (Done) return;

			Done = true;

			if (Timer !== undefined) clearTimeout(Timer);

			if (Pending.get(Key) === Finish) {
				Pending.delete(Key);
			}

			Resolve(Value);
		};

		Pending.set(Key, Finish);

		Timer = setTimeout(() => Finish(undefined), 120_000);
	});
};
