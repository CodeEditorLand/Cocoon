/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/WaitForExtensionHostStorageFlush.ts: waits for every tracked storage RPC to settle.
 *
 * @module Protocol/ReverseDefaults/Function/WaitForExtensionHostStorageFlush
 */

import State from "../Value/State.js";

import {
	ScheduleTimeout,
	Sleep,
	SystemClock,
	type Clock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

/**
 * Waits for every tracked storage RPC to settle, after one event-loop tick so
 * a zero-delay memento scheduler can enqueue its `$setValue` call.
 */
export default async (
	TimeoutMilliseconds: number,

	Clock: Clock = SystemClock,
): Promise<boolean> => {

	const Budget = Math.max(
		0,

		Number.isFinite(TimeoutMilliseconds) ? TimeoutMilliseconds : 0,
	);

	const Tick = Math.min(25, Budget);

	if (Tick > 0) {
		await Sleep(Clock, Tick);
	}

	if (State.PendingStorageCalls === 0) return true;

	const Remaining = Math.max(0, Budget - Tick);

	let Wake: (() => void) | undefined;

	let Timer: Timer | undefined;

	const Flushed = new Promise<boolean>((Resolve) => {
		Wake = () => Resolve(true);

		State.StorageFlushWaiters.push(Wake);
	});

	const TimedOut = new Promise<boolean>((Resolve) => {
		Timer = ScheduleTimeout(Clock, () => Resolve(false), Remaining);

		if (!Timer.IsActive()) Resolve(false);
	});

	const Result = await Promise.race([Flushed, TimedOut]);

	Timer?.Cancel();

	if (!Result && Wake) {
		const Index = State.StorageFlushWaiters.indexOf(Wake);

		if (Index >= 0) State.StorageFlushWaiters.splice(Index, 1);
	}

	return Result;
};
