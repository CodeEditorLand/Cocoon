/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/CoalesceSCMFrame.ts: bounded burst coalescing for SCM ext-host frames on the raw relay.
 *
 * @module Protocol/Server/Function/Notification/CoalesceSCMFrame
 *
 * ## Contract
 *
 * - `QueueSCMFrame(Frame, Bytes) -> boolean`: routes one already-validated,
 *   raw-relayed SCM request frame through the source coalescer.
 *   - Coalescable rows come from the shared `Relay/Function/Flow/Classify` plan
 *     (provider/group/input-box/validation/history/artifact updates) and are
 *     merged with `Relay/Function/Flow/Fold`, so the Relay scheduler and the raw
 *     relay apply the same ordering, last-writer-wins and feature-union rules.
 *   - Only consecutive frames with the same coalescing key, wire method and
 *     rpcId fold into the pending tail. Any other frame flushes the pending
 *     batch first, so a call is never reordered past an intervening request.
 *   - Only JSON-argument requests without a cancellation token (message type 1)
 *     coalesce; mixed-argument frames (types 3/4) and cancellation-bearing
 *     frames (types 2/4) are never merged, and a Cancel frame flushes the batch
 *     before it is relayed unchanged. Registration/unregistration rows have no
 *     Classify key and always relay as their own frames.
 *   - The batch flushes on a bounded trailing window, when a non-coalescable
 *     frame arrives, when the batch reaches `MaxBatchFrames`/`MaxBatchBytes`,
 *     or when `FlushSCMRelayBatch()` is called. A single-frame batch relays its
 *     original bytes unchanged.
 *   - When a batch with folded calls flushes, the base request ID is registered
 *     with `ReplyState.Folded` so `RouteRendererFrame` fans the renderer's
 *     reply out to every folded request ID and settles each pending wait; the
 *     merged frame carries the base request ID and the latest merged state.
 * - `EnqueueExtHostFrame(Bytes)` appends one frame to the ordered
 *   `State.ReplyQueue` relay (`extensionHostMessage`), tracks pending
 *   frames/bytes and logs relay failures once per distinct message.
 * - `FlushSCMRelayBatch()` enqueues the pending batch immediately.
 * - Backpressure: `PendingRelayFrames`/`PendingRelayBytes` (queued relay plus
 *   pending batch plus the candidate) are bounded by `SCMRelayLimits`. An SCM
 *   frame over the bound is refused explicitly: its pending renderer wait is
 *   cancelled with `Cocoon:SCMRelay:Backpressure:...` (or, without a pending
 *   wait, a synthetic ReplyErrError is written to the ext host), the refusal is
 *   counted and the function returns `false`; the frame is never silently
 *   dropped.
 */

import {
	ScheduleTimeout,
	SystemClock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import Classify from "../../../Relay/Function/Flow/Classify.js";

import Fold, { CanFold } from "../../../Relay/Function/Flow/Fold.js";

import CreateReplyError from "../../../Reply/Function/CreateReplyError.js";

import ReplyState from "../../../Reply/Value/ReplyState.js";

import {
	EncodeExtHostErrorReplyFrame,
	EncodeExtHostRequestFrame,
} from "../../../Validation/EncodeExtHostFrame.js";

import type {
	ValidatedExtHostFrame,
	ValidatedRequestFrame,
} from "../../../Validation/ValidatedExtHostFrame.js";

import ExtensionHostMessageMethod from "../../Value/ExtensionHostMessageMethod.js";

import SCMRelayState, {
	SCMRelayLimits,
	type SCMRelayBatch,
} from "../../Value/SCMRelayState.js";

import State from "../../Value/State.js";

import { WriteExtHostFrame } from "../ExtHost/SendToExtHost.js";

import EncodeExtHostMessagePayload from "./EncodeExtHostMessagePayload.js";

import RelayNotificationToMountain from "./RelayNotificationToMountain.js";

const SCMSurface = "ExtHostRPC/MainThreadSCMShape";

interface SCMFramePlan {
	readonly Key: string;

	readonly WireMethod: string;
}

/** Whether a validated frame is an SCM request row on the raw relay. */
export const IsSCMFrame = (Frame: ValidatedExtHostFrame): boolean =>
	Frame.Body.Kind === "Request" &&
	typeof Frame.Body.Method === "string" &&
	Frame.Body.Method.startsWith("$scm:");

/** Classifies one SCM request frame for coalescing; undefined keeps it separate. */
export const PlanSCMFrame = (
	Frame: ValidatedRequestFrame,
): SCMFramePlan | undefined => {
	if (Frame.Body.MessageType !== 1) return undefined;

	if (!Frame.Body.Method.startsWith("$scm:")) return undefined;

	if (!CanFold(Frame.Body.Method, Frame.Body.Arguments)) return undefined;

	const Plan = Classify(Frame.Body.Method, SCMSurface, Frame.Body.Arguments);

	if (Plan.Key === undefined) return undefined;

	return { Key: Plan.Key, WireMethod: Frame.Body.Method };
};

/** Appends one frame to the ordered relay queue and tracks pending relay load. */
export const EnqueueExtHostFrame = (Bytes: Uint8Array): void => {
	const Parameter = EncodeExtHostMessagePayload(Bytes);

	const Generation = SCMRelayState.Generation;

	const FrameBytes = Bytes.byteLength;

	SCMRelayState.PendingRelayFrames += 1;

	SCMRelayState.PendingRelayBytes += FrameBytes;

	State.ReplyQueue = State.ReplyQueue.then(async () => {
		try {
			await RelayNotificationToMountain(
				ExtensionHostMessageMethod,

				Parameter,
			);
		} finally {
			if (SCMRelayState.Generation === Generation) {
				SCMRelayState.PendingRelayFrames = Math.max(
					0,

					SCMRelayState.PendingRelayFrames - 1,
				);

				SCMRelayState.PendingRelayBytes = Math.max(
					0,

					SCMRelayState.PendingRelayBytes - FrameBytes,
				);
			}
		}
	}).catch((Failure: unknown) => {
		const Message =
			Failure instanceof Error ? Failure.message : String(Failure);

		if (Message !== State.LastReplyError) {
			State.LastReplyError = Message;

			console.error("[cocoon] ext-host reply relay failed:", Message);
		}
	});
};

/** Enqueues the pending batch immediately, merging folded calls when present. */
export const FlushSCMRelayBatch = (): void => {
	SCMRelayState.Timer?.Cancel();

	SCMRelayState.Timer = undefined;

	const Batch = SCMRelayState.Batch;

	if (!Batch) return;

	SCMRelayState.Batch = undefined;

	SCMRelayState.Batches += 1;

	if (Batch.Folded.length === 0) {
		EnqueueExtHostFrame(Batch.BaseBytes);

		return;
	}

	ReplyState.Folded.set(
		Batch.RequestID,

		Batch.Folded.map((Call) => Call.RequestID),
	);

	EnqueueExtHostFrame(
		EncodeExtHostRequestFrame(
			Batch.RequestID,

			Batch.RPCID,

			Batch.WireMethod,

			Batch.Arguments,
		),
	);
};

const RefuseSCMFrame = (
	Frame: ValidatedRequestFrame,

	Reason: string,
): false => {
	const Message = `Cocoon:SCMRelay:Backpressure:${Reason}:${Frame.Body.Method}`;

	SCMRelayState.Refused += 1;

	const Pending = ReplyState.Pending.get(Frame.Body.RequestID);

	if (Pending) {
		ReplyState.Pending.delete(Frame.Body.RequestID);

		Pending.Cancel(
			CreateReplyError(
				ErrorCode.Unavailable,

				Message,

				{
					Method: Frame.Body.Method,

					RequestID: String(Frame.Body.RequestID),
				},

				"Unavailable",
			),
		);
	} else {
		WriteExtHostFrame(
			EncodeExtHostErrorReplyFrame(Frame.Body.RequestID, Message),
		);
	}

	if (Message !== SCMRelayState.LastRefusal) {
		SCMRelayState.LastRefusal = Message;

		console.error("[cocoon] refused SCM ext-host frame:", Message);
	}

	return false;
};

const AdmitSCMFrame = (
	Frame: ValidatedRequestFrame,

	Bytes: number,
): boolean => {
	const Batch = SCMRelayState.Batch;

	const BatchFrames = Batch ? 1 : 0;

	const BatchBytes = Batch?.Bytes ?? 0;

	if (
		SCMRelayState.PendingRelayFrames + BatchFrames + 1 >
			SCMRelayLimits.MaxPendingRelayFrames ||
		SCMRelayState.PendingRelayBytes + BatchBytes + Bytes >
			SCMRelayLimits.MaxPendingRelayBytes
	) {
		return RefuseSCMFrame(Frame, "queue_full");
	}

	return true;
};

const StartBatch = (
	Frame: ValidatedRequestFrame,

	Bytes: Uint8Array,

	Plan: SCMFramePlan,
): void => {
	const Batch: SCMRelayBatch = {
		Arguments: [...Frame.Body.Arguments],

		BaseBytes: Bytes,

		Bytes: Bytes.byteLength,

		Folded: [],

		Key: Plan.Key,

		RPCID: Frame.Body.RPCID,

		RequestID: Frame.Body.RequestID,

		WireMethod: Plan.WireMethod,
	};

	SCMRelayState.Batch = Batch;

	const Timer = ScheduleTimeout(
		SystemClock,

		() => {
			if (SCMRelayState.Timer === Timer) SCMRelayState.Timer = undefined;

			FlushSCMRelayBatch();
		},

		SCMRelayLimits.WindowMilliseconds,
	);

	Timer.Unreference();

	if (!Timer.IsActive()) {
		SCMRelayState.Timer = undefined;

		FlushSCMRelayBatch();

		return;
	}

	SCMRelayState.Timer = Timer;
};

/**
 * Routes one validated, raw-relayed SCM request frame through coalescing.
 * Returns `false` only when the frame was refused under explicit backpressure.
 */
export const QueueSCMFrame = (
	Frame: ValidatedRequestFrame,

	Bytes: Uint8Array,
): boolean => {
	const Plan = PlanSCMFrame(Frame);

	if (!Plan) {
		FlushSCMRelayBatch();

		if (!AdmitSCMFrame(Frame, Bytes.byteLength)) return false;

		EnqueueExtHostFrame(Bytes);

		return true;
	}

	if (!AdmitSCMFrame(Frame, Bytes.byteLength)) return false;

	const Batch = SCMRelayState.Batch;

	if (
		Batch &&
		Batch.Key === Plan.Key &&
		Batch.WireMethod === Plan.WireMethod &&
		Batch.RPCID === Frame.Body.RPCID &&
		Batch.Folded.length + 1 < SCMRelayLimits.MaxBatchFrames &&
		Batch.Bytes + Bytes.byteLength <= SCMRelayLimits.MaxBatchBytes
	) {
		Batch.Arguments = Fold(Batch.WireMethod, Batch.Arguments, [
			Frame.Body.Arguments,
		]);

		Batch.Folded.push({
			Arguments: Frame.Body.Arguments,

			RequestID: Frame.Body.RequestID,
		});

		Batch.Bytes += Bytes.byteLength;

		SCMRelayState.Coalesced += 1;

		return true;
	}

	if (Batch) FlushSCMRelayBatch();

	StartBatch(Frame, Bytes, Plan);

	return true;
};

export default QueueSCMFrame;
