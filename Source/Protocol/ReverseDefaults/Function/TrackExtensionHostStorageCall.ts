/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/TrackExtensionHostStorageCall.ts: counts one in-flight storage RPC and wakes flush waiters when it settles.
 *
 * @module Protocol/ReverseDefaults/Function/TrackExtensionHostStorageCall
 */

import State from "../Value/State.js";

/**
 * Counts one in-flight storage RPC and wakes flush waiters when it settles.
 *
 * Returns the original promise/value unchanged so the RPC protocol still
 * observes the same reply or rejection.
 */
export default (Result: any): any => {

	if (!Result || typeof Result.then !== "function") return Result;

	State.PendingStorageCalls += 1;

	const Done = (): void => {
		if (State.PendingStorageCalls > 0) State.PendingStorageCalls -= 1;

		if (State.PendingStorageCalls === 0) {
			for (const Wake of State.StorageFlushWaiters.splice(0)) Wake();
		}
	};

	try {
		Result.then(Done, Done);
	} catch {
		Done();
	}

	return Result;
};
