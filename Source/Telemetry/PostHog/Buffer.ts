/**
 * # Cocoon/Source/Telemetry/PostHog/Buffer.ts: in-memory event queue and flush scheduler.
 *
 * @module Telemetry/PostHog/Buffer
 *
 * ## Contract
 *
 * - `CreateBuffer(Config, DistinctIdentifier) -> Buffer` (default export): returns `{ Enqueue, Drain }`.
 * - `Enqueue(Name, Properties) -> void`: appends an event; flushes immediately when the queue reaches `Config.BatchMaximum`, otherwise arms one timer for `Config.BatchWindowMilliseconds`.
 * - `Drain() -> void`: clears the pending timer and sends the queue synchronously through `Transport`.
 * - A flush MUST swap the queue before sending, so an empty queue sends nothing and new events cannot join the batch in flight.
 * - The timer MUST be `unref()`ed so a pending batch does not keep the event loop alive.
 *
 * ## Limits
 *
 * - Does not reset the timer on each enqueue: the window starts at the first event of a batch, not the last.
 * - Does not retry or await delivery; `Drain` starts the request and returns.
 * - Does not bound memory if sends fail; events are dropped, not requeued.
 */

import type { Configuration } from "./Configuration.js";
import Event, { type Properties, type Event as QueuedEvent } from "./Event.js";
import Transport from "./Transport.js";

/** In-memory event queue; `Enqueue` appends and `Drain` flushes through `Transport`. */
export type Buffer = {
	readonly Enqueue: (Name: string, Properties: Properties) => void;

	readonly Drain: () => void;
};

/** Creates a buffer bound to `Config` and `DistinctIdentifier`. */
export default (Config: Configuration, DistinctIdentifier: string): Buffer => {
	let Queue: QueuedEvent[] = [];

	let FlushTimer: NodeJS.Timeout | undefined;

	const Send = (): void => {
		if (Queue.length === 0) return;

		const Pending = Queue;

		Queue = [];

		Transport(Config.Host, Config.Key, DistinctIdentifier, Pending);
	};

	const ScheduleFlush = (): void => {
		if (FlushTimer) return;

		FlushTimer = setTimeout(() => {
			FlushTimer = undefined;

			Send();
		}, Config.BatchWindowMilliseconds);

		(FlushTimer as unknown as { unref?: () => void }).unref?.();
	};

	return {
		Drain: (): void => {
			if (FlushTimer) {
				clearTimeout(FlushTimer);

				FlushTimer = undefined;
			}

			Send();
		},

		Enqueue: (Name: string, Properties: Properties): void => {
			Queue.push(Event.Create(Name, Properties));

			if (Queue.length >= Config.BatchMaximum) {
				Send();

				return;
			}

			ScheduleFlush();
		},
	};
};
