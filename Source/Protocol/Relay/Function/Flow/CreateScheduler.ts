/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/CreateScheduler: bounded HTTP/2 admission with tail coalescing and transport retry.
 *
 * @module Protocol/Relay/Function/Flow/CreateScheduler
 */

import {
	ScheduleTimeout,
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import {
	CreateContainer,
	ToContainerCount,
} from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	ContainerCount,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import Classify from "./Classify.js";

import Fold, { CanFold } from "./Fold.js";

import type FlowRequest from "./Interface/FlowRequest.js";

import IsTransient from "./IsTransient.js";

import Limits from "./Limits.js";

/** A pending caller waiting for the result of one (possibly merged) request. */
interface Waiter {
	Resolve: (Value: any) => void;

	Reject: (Failure: Error) => void;
}

/** One queued request: its original parameters plus the calls folded into it. */
interface Entry extends FlowRequest {
	Key: string | undefined;

	Retryable: boolean;

	Foldable: boolean;

	Later: any[];

	Waiters: Waiter[];

	Attempt: number;

	Bytes: number;
}

/** Typed body of the Relay scheduler diagnostics snapshot Container row. */
export interface SchedulerSnapshotBody {
	InFlight: ContainerCount;

	Queued: ContainerCount;

	QueuedBytes: ContainerCount;

	Coalesced: ContainerCount;

	Retried: ContainerCount;

	Rejected: ContainerCount;

	Delivered: ContainerCount;

	Failed: ContainerCount;
}

export interface SchedulerSnapshotKind extends Kind {
	readonly Body: SchedulerSnapshotBody;

	readonly Name: "SchedulerSnapshot";

	readonly Facets: NoFacets;
}

/** Counters exposed for diagnostics and tests as one Container row. */
export type SchedulerSnapshot = Container<SchedulerSnapshotKind>;

/**
 * Create one flow controller over `Send`.
 *
 * - At most `Bounds.MaxInFlight` calls are in flight at once; the rest wait in
 *   a FIFO bounded by `Bounds.MaxQueued` entries and `Bounds.MaxQueuedBytes`.
 * - A call whose `Classify` key equals the pending tail's key and wire method
 *   is folded into that tail instead of taking a new slot, so a burst of
 *   decoration or SCM updates for one provider travels as one stream.
 * - An idempotent call whose stream was reset by transport backpressure is
 *   retried with exponential backoff while it keeps its in-flight slot, which
 *   preserves FIFO order with every later request.
 * - A call that cannot be admitted fails explicitly with
 *   `Relay:Backpressure:...`; nothing is silently dropped.
 */
export default (
	Send: (Entry: FlowRequest) => Promise<any>,

	Bounds = Limits,

	Clock: Clock = SystemClock,
) => {
	let InFlight = 0;

	let QueuedBytes = 0;

	let Coalesced = 0;

	let Retried = 0;

	let Rejected = 0;

	let Delivered = 0;

	let Failed = 0;

	const Pending: Entry[] = [];

	let Head = 0;

	const Pump = (): void => {
		while (InFlight < Bounds.MaxInFlight && Head < Pending.length) {
			const Entry = Pending[Head];

			Pending[Head] = undefined as unknown as Entry;

			Head += 1;

			QueuedBytes -= Entry.Bytes;

			if (QueuedBytes < 0) QueuedBytes = 0;

			if (Head === Pending.length) {
				Pending.length = 0;

				Head = 0;
			}

			InFlight += 1;

			Start(Entry);
		}
	};

	const Start = (Entry: Entry): void => {
		if (Entry.Later.length > 0) {
			Entry.Parameters = Fold(
				Entry.WireMethod,

				Entry.Parameters,

				Entry.Later,
			);

			Entry.Later = [];

			Entry.ParamText = JSON.stringify(Entry.Parameters);
		}

		Entry.Attempt += 1;

		const Attempt = (): void => {
			Promise.resolve()
				.then(() => Send(Entry))
				.then(
					(Value: any) => {
						InFlight -= 1;

						Delivered += 1;

						for (const Waiter of Entry.Waiters) {
							Waiter.Resolve(Value);
						}

						Pump();
					},

					(Failure: unknown) => {
						if (
							Entry.Retryable &&
							Entry.Attempt < Bounds.MaxAttempts &&
							IsTransient(Failure)
						) {
							Entry.Attempt += 1;

							Retried += 1;

							ScheduleTimeout(
								Clock,

								Attempt,

								Math.min(
									Bounds.RetryMaxDelayMs,

									Bounds.RetryBaseDelayMs *
										2 ** (Entry.Attempt - 2),
								) +
									Math.floor(
										Math.random() * Bounds.RetryBaseDelayMs,
									),
							);

							return;
						}

						InFlight -= 1;

						Failed += 1;

						const Error_ =
							Failure instanceof Error
								? Failure
								: new Error(String(Failure));

						for (const Waiter of Entry.Waiters) {
							Waiter.Reject(Error_);
						}

						Pump();
					},
				);
		};

		Attempt();
	};

	const Submit = (Request: FlowRequest): Promise<any> => {
		const Plan = Classify(
			Request.WireMethod,

			Request.Surface,

			Request.Parameters,
		);

		const Bytes = Buffer.byteLength(Request.ParamText, "utf8");

		const Tail =
			Pending.length > Head ? Pending[Pending.length - 1] : undefined;

		if (
			Plan.Key !== undefined &&
			CanFold(Request.WireMethod, Request.Parameters) &&
			Tail !== undefined &&
			Tail.Key === Plan.Key &&
			Tail.Foldable &&
			Tail.WireMethod === Request.WireMethod
		) {
			if (QueuedBytes + Bytes > Bounds.MaxQueuedBytes) {
				Rejected += 1;

				return Promise.reject(
					new Error(
						`Relay:Backpressure:queue_bytes:${Request.WireMethod}`,
					),
				);
			}

			QueuedBytes += Bytes;

			Tail.Bytes += Bytes;

			Tail.Later.push(Request.Parameters);

			Coalesced += 1;

			return new Promise((Resolve, Reject) => {
				Tail.Waiters.push({ Reject, Resolve });
			});
		}

		if (
			Pending.length - Head >= Bounds.MaxQueued ||
			QueuedBytes + Bytes > Bounds.MaxQueuedBytes
		) {
			Rejected += 1;

			return Promise.reject(
				new Error(
					`Relay:Backpressure:queue_full:${Request.WireMethod}`,
				),
			);
		}

		const Entry: Entry = {
			...Request,

			Clock: Request.Clock ?? Clock,

			Attempt: 0,

			Bytes,

			Key: Plan.Key,

			Foldable:
				Plan.Key !== undefined &&
				CanFold(Request.WireMethod, Request.Parameters),

			Later: [],

			Retryable: Plan.Retryable,

			Waiters: [],
		};

		const Promise_ = new Promise<any>((Resolve, Reject) => {
			Entry.Waiters.push({ Reject, Resolve });
		});

		Pending.push(Entry);

		QueuedBytes += Bytes;

		Pump();

		return Promise_;
	};

	const Snapshot = (): SchedulerSnapshot =>
		CreateContainer<SchedulerSnapshotKind>("SchedulerSnapshot", {
			Coalesced: ToContainerCount(Coalesced),

			Delivered: ToContainerCount(Delivered),

			Failed: ToContainerCount(Failed),

			InFlight: ToContainerCount(InFlight),

			Queued: ToContainerCount(Pending.length - Head),

			QueuedBytes: ToContainerCount(QueuedBytes),

			Rejected: ToContainerCount(Rejected),

			Retried: ToContainerCount(Retried),
		});

	return { Snapshot, Submit };
};
