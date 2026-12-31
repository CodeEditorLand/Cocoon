/**
 * # Cocoon/Source/Protocol/Server/Value/SCMRelayState.ts: mutable state for SCM ext-host frame coalescing on the raw relay.
 *
 * @module Protocol/Server/Value/SCMRelayState
 *
 * ## Contract
 *
 * - One pending batch holds the first SCM request frame of a burst (`RequestID`,
 *   `RPCID`, `WireMethod`, `Key`, merged `Arguments`) plus the calls folded into
 *   it (`Folded`). `Bytes` is the sum of the original frame sizes, so the bound
 *   is checked against what the ext host actually produced.
 * - `PendingRelayFrames`/`PendingRelayBytes` account for every frame enqueued
 *   on `State.ReplyQueue` through `QueueExtHostReply` until its notification
 *   settles; a session reset bumps `Generation` so an in-flight send from the
 *   previous session cannot decrement the new session's counters.
 * - `Coalesced`, `Batches`, `Refused` and `FannedOutReplies` are per-session
 *   diagnostics exposed by `SCMRelaySnapshot()`.
 * - `SCMRelayLimits` are the explicit static baselines for the raw ext-host
 *   relay (the authored Common Transport Policy coalescing rows cover `sky://`
 *   channels only; the SCM hot path has no `sky://scm/*` channel).
 *   `MaxPendingRelayFrames`/`MaxPendingRelayBytes` bound the pending batch plus
 *   the queued SCM relay; overflow refuses the request explicitly instead of
 *   dropping it. `MaxBatchFrames`/`MaxBatchBytes` flush the batch early and
 *   start a new bounded batch.
 * - `ResetSCMRelayState()` clears the batch, cancels its flush timer, resets
 *   the fan-out counter and bumps the generation; `AttachExtHost` and
 *   `DetachExtHost` call it at every ext-host session boundary (their
 *   `ResetReplyRouting` call clears `ReplyState.Folded`).
 */

import type { Timer } from "@codeeditorland/common/Target/Function/Clock.js";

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

/** One SCM request frame folded into a pending batch. */
export interface SCMRelayFoldedCall {
	readonly RequestID: number;

	readonly Arguments: readonly unknown[];
}

/** The bounded pending SCM relay batch. */
export interface SCMRelayBatch {
	readonly RequestID: number;

	readonly RPCID: number;

	readonly WireMethod: string;

	readonly Key: string;

	/** Original bytes of the base frame; relayed unchanged when nothing folded. */
	readonly BaseBytes: Uint8Array;

	Arguments: unknown[];

	readonly Folded: SCMRelayFoldedCall[];

	Bytes: number;
}

/** Typed body of the SCM raw-relay diagnostics snapshot Container row. */
export interface SCMRelaySnapshotBody {
	readonly BatchFrames: ContainerCount;

	readonly BatchBytes: ContainerCount;

	readonly Batches: ContainerCount;

	readonly Coalesced: ContainerCount;

	readonly FannedOutReplies: ContainerCount;

	readonly PendingRelayBytes: ContainerCount;

	readonly PendingRelayFrames: ContainerCount;

	readonly Refused: ContainerCount;
}

export interface SCMRelaySnapshotKind extends Kind {
	readonly Body: SCMRelaySnapshotBody;

	readonly Name: "SCMRelaySnapshot";

	readonly Facets: NoFacets;
}

/** Counters and depth exposed for diagnostics and tests as one Container row. */
export type SCMRelaySnapshot = Container<SCMRelaySnapshotKind>;

/** Static bounds for one ext-host session's SCM raw-relay coalescing. */
export const SCMRelayLimits = {
	MaxBatchBytes: 2 * 1024 * 1024,

	MaxBatchFrames: 256,

	MaxPendingRelayBytes: 16 * 1024 * 1024,

	MaxPendingRelayFrames: 4096,

	WindowMilliseconds: 8,
} as const;

/** Mutable module state owned by the SCM raw-relay coalescer. */
export interface SCMRelayStateShape {
	Generation: number;

	Batch: SCMRelayBatch | undefined;

	Timer: Timer | undefined;

	PendingRelayFrames: number;

	PendingRelayBytes: number;

	Coalesced: number;

	Batches: number;

	Refused: number;

	FannedOutReplies: number;

	LastRefusal: string;
}

const State: SCMRelayStateShape = {
	Batch: undefined,

	Batches: 0,

	Coalesced: 0,

	FannedOutReplies: 0,

	Generation: 1,

	LastRefusal: "",

	PendingRelayBytes: 0,

	PendingRelayFrames: 0,

	Refused: 0,

	Timer: undefined,
};

/** Current coalescing counters and pending depth as one Container row. */
export const SCMRelaySnapshot = (): SCMRelaySnapshot =>
	CreateContainer<SCMRelaySnapshotKind>("SCMRelaySnapshot", {
		BatchBytes: ToContainerCount(State.Batch?.Bytes ?? 0),

		BatchFrames: ToContainerCount(
			State.Batch ? 1 + State.Batch.Folded.length : 0,
		),

		Batches: ToContainerCount(State.Batches),

		Coalesced: ToContainerCount(State.Coalesced),

		FannedOutReplies: ToContainerCount(State.FannedOutReplies),

		PendingRelayBytes: ToContainerCount(State.PendingRelayBytes),

		PendingRelayFrames: ToContainerCount(State.PendingRelayFrames),

		Refused: ToContainerCount(State.Refused),
	});

/** Clears the pending batch and counters for a new ext-host session. */
export const ResetSCMRelayState = (): void => {
	State.Timer?.Cancel();

	State.Timer = undefined;

	State.Batch = undefined;

	State.Generation += 1;

	State.PendingRelayFrames = 0;

	State.PendingRelayBytes = 0;

	State.Coalesced = 0;

	State.Batches = 0;

	State.Refused = 0;

	State.FannedOutReplies = 0;

	State.LastRefusal = "";
};

export default State;
