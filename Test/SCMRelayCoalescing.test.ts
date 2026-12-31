/**
 * # Cocoon/Test/SCMRelayCoalescing.test.ts: bounded SCM raw-relay burst coalescing, ordering, reply fan-out and backpressure gate.
 *
 * @module Test/SCMRelayCoalescing
 *
 * ## Contract
 *
 * - Consecutive raw-relayed SCM state updates (`$scm:*`) for one target and
 *   wire method fold into one bounded merged frame; single-frame batches relay
 *   their original bytes unchanged.
 * - Merging applies the shared Relay `Fold` semantics: resource splices
 *   concatenate in order, group/source-control features shallow-merge, and
 *   last-writer-wins setters/snapshots keep the latest value.
 * - Ordering is preserved across coalesced batches, intervening registration
 *   or non-SCM frames, and different coalescing keys; the batch also flushes on
 *   the bounded trailing window.
 * - Cancellation-bearing (type 2/4), mixed-argument (type 3/4) and Cancel (type
 *   6) frames are never folded; they flush the pending batch first and relay
 *   unchanged.
 * - One renderer reply for the base request fans out one patched reply per
 *   folded request ID, settles every pending wait with its own envelope,
 *   suppresses Cocoon's duplicate replies, and drops duplicate base replies
 *   while folded waits remain.
 * - The pending batch and relay queue are bounded; overflow refuses the SCM
 *   frame explicitly (`Cocoon:SCMRelay:Backpressure:...`), cancelling a pending
 *   renderer wait or writing a synthetic error reply when none exists.
 *
 * ## Limits
 *
 * - Uses an injected Relay notification mock and a manual reply clock; no
 *   Mountain process or HTTP/2 session is needed.
 */

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	AwaitRendererReply,
	BeginExtHostRequest,
	CancelExtHostRequest,
	PruneReplyState,
	ResetReplyRouting,
	ResolveReplyRoute,
	RouteRendererFrame,
	ShouldSuppressCocoonReply,
} from "../Source/Protocol/Reply.js";

import ReplyState from "../Source/Protocol/Reply/Value/ReplyState.js";

import {
	AttachExtHost,
	DetachExtHost,
	FlushSCMRelayBatch,
	ResetSCMRelayState,
	SCMRelayLimits,
	SCMRelaySnapshot,
	SendToExtHost,
} from "../Source/Protocol/Server.js";

import QueueExtHostReply from "../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

import State from "../Source/Protocol/Server/Value/State.js";

import {
	EncodeExtHostRequestFrame,
	PatchExtHostFrameRequestID,
} from "../Source/Protocol/Validation/EncodeExtHostFrame.js";

import ValidateExtHostFrame from "../Source/Protocol/Validation/ValidateExtHostFrame.js";

const { Relay } = vi.hoisted(() => ({
	Relay: vi.fn(async () => {}),
}));

vi.mock(
	"../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",

	() => ({ default: (...Arguments: unknown[]) => Relay(...Arguments) }),
);

const SCM = "ExtHostRPC/MainThreadSCMShape";

const SCMRPCID = 1;

const Delivered: Uint8Array[] = [];

const WriteUInt32BE = (
	Bytes: Uint8Array,

	Offset: number,

	Value: number,
): void => {
	Bytes[Offset] = (Value >>> 24) & 0xff;

	Bytes[Offset + 1] = (Value >>> 16) & 0xff;

	Bytes[Offset + 2] = (Value >>> 8) & 0xff;

	Bytes[Offset + 3] = Value & 0xff;
};

const FrameRequestID = (Bytes: Uint8Array): number =>
	Bytes[1]! * 0x1000000 + ((Bytes[2]! << 16) | (Bytes[3]! << 8) | Bytes[4]!);

const RequestFrame = (
	RequestID: number,

	Method: string,

	Arguments: unknown[],

	Type = 1,

	RPCID = SCMRPCID,
): Uint8Array => {
	const Frame = EncodeExtHostRequestFrame(
		RequestID,

		RPCID,

		Method,

		Arguments,
	);

	if (Type !== 1) Frame[0] = Type;

	return Frame;
};

const MixedFrame = (
	RequestID: number,

	Method: string,

	Arguments: unknown[],
): Uint8Array => {
	const MethodBytes = Buffer.from(Method, "utf8");

	const Header = Buffer.alloc(7 + MethodBytes.length);

	Header[0] = 3;

	Header.writeUInt32BE(RequestID, 1);

	Header[5] = SCMRPCID;

	Header[6] = MethodBytes.length;

	MethodBytes.copy(Header, 7);

	const Parts: Buffer[] = [Buffer.from([Arguments.length])];

	for (const Argument of Arguments) {
		const Text = Buffer.from(JSON.stringify(Argument), "utf8");

		const Length = Buffer.alloc(4);

		Length.writeUInt32BE(Text.length, 0);

		Parts.push(Buffer.from([1]), Length, Text);
	}

	return Uint8Array.from(Buffer.concat([Header, ...Parts]));
};

const ControlFrame = (Type: number, RequestID: number): Uint8Array => {
	const Frame = new Uint8Array(5);

	Frame[0] = Type;

	WriteUInt32BE(Frame, 1, RequestID);

	return Frame;
};

const ReplyJSONFrame = (
	Type: 9 | 11,

	RequestID: number,

	Value: unknown,
): Uint8Array => {
	const Text = Buffer.from(JSON.stringify(Value), "utf8");

	const Header = Buffer.alloc(9);

	Header[0] = Type;

	Header.writeUInt32BE(RequestID, 1);

	Header.writeUInt32BE(Text.length, 5);

	return Uint8Array.from(Buffer.concat([Header, Text]));
};

const FrameMethod = (Bytes: Uint8Array): string => {
	const Validated = ValidateExtHostFrame(Bytes);

	if (!Validated.Accept || Validated.Frame.Body.Kind !== "Request") {
		throw new Error("expected a validated request frame");
	}

	return Validated.Frame.Body.Method;
};

const FrameArguments = (Bytes: Uint8Array): unknown[] => {
	const Validated = ValidateExtHostFrame(Bytes);

	if (!Validated.Accept || Validated.Frame.Body.Kind !== "Request") {
		throw new Error("expected a validated request frame");
	}

	return [...Validated.Frame.Body.Arguments];
};

const RelayedFrames = (): Uint8Array[] =>
	Relay.mock.calls.map(([, Parameter]) =>
		Uint8Array.from(
			JSON.parse((Parameter as Buffer).toString("utf8")).data,
		),
	);

const FlushRelay = async (): Promise<void> => {
	await State.ReplyQueue;

	for (let Index = 0; Index < 8; Index += 1) await Promise.resolve();
};

const InstallSink = (): void => {
	Delivered.length = 0;

	State.ExtHost = {
		OnData: () => undefined,

		Send: (Bytes: Uint8Array) => {
			Delivered.push(Uint8Array.from(Bytes));
		},
	};

	State.ExtHostReady = true;

	State.PendingExtHostFrames = [];

	State.PendingExtHostBytes = 0;
};

const BeginPending = (
	RequestID: number,

	Method = "$scm:updateGroup",

	Arguments: unknown[] = [0, 1, {}],
): Promise<unknown> => {
	const Context = BeginExtHostRequest(
		RequestID,

		1,

		Method,

		SCMRPCID,

		"MainThreadSCMShape",
	);

	return AwaitRendererReply(
		Context,

		SCM,

		Method,

		ResolveReplyRoute(SCM, Method),

		Arguments,
	);
};

beforeEach(async () => {
	await State.ReplyQueue;

	Relay.mockReset();

	Relay.mockImplementation(async () => {});

	ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

	ResetSCMRelayState();

	InstallSink();
});

afterEach(async () => {
	ResetReplyRouting();

	ResetSCMRelayState();

	await State.ReplyQueue;

	State.ExtHost = undefined;

	State.ExtHostReady = false;

	State.PendingExtHostFrames = [];

	State.PendingExtHostBytes = 0;

	vi.restoreAllMocks();
});

describe("SCM raw-relay burst coalescing", () => {
	it("coalesces a burst of consecutive SCM resource splices into one merged frame", async () => {
		const First = RequestFrame(10, "$scm:spliceResourceStates", [
			0,

			[[0, 1]],
		]);

		const Second = RequestFrame(11, "$scm:spliceResourceStates", [
			0,

			[[1, 0, { resourceUri: "file:///a" }]],
		]);

		const Third = RequestFrame(12, "$scm:spliceResourceStates", [
			0,

			[[2, 0, { resourceUri: "file:///b" }]],
		]);

		expect(QueueExtHostReply(First)).toBe(true);

		expect(QueueExtHostReply(Second)).toBe(true);

		expect(QueueExtHostReply(Third)).toBe(true);

		expect(Relay).not.toHaveBeenCalled();

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 3,

				Batches: 0,

				Coalesced: 2,

				PendingRelayFrames: 0,
			},
		});

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed).toHaveLength(1);

		const Validated = ValidateExtHostFrame(Relayed[0]!);

		expect(Validated.Accept).toBe(true);

		if (!Validated.Accept || Validated.Frame.Body.Kind !== "Request") return;

		expect(Validated.Frame).toMatchObject({
			Kind: "Request",

			MessageType: 1,

			Method: "$scm:spliceResourceStates",

			RPCID: SCMRPCID,

			RequestID: 10,
		});

		expect(Validated.Frame.Body.Arguments).toEqual([
			0,

			[
				[0, 1],

				[1, 0, { resourceUri: "file:///a" }],

				[2, 0, { resourceUri: "file:///b" }],
			],
		]);

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 0,

				Batches: 1,

				Coalesced: 2,
			},
		});
	});

	it("merges partial SCM feature updates, keeps latest setters, and orders distinct targets", async () => {
		for (const Frame of [
			RequestFrame(20, "$scm:updateGroup", [
				0,

				1,

				{ hideWhenEmpty: false, label: "Changes" },
			]),

			RequestFrame(21, "$scm:updateGroup", [
				0,

				1,

				{ hideWhenEmpty: true },
			]),

			RequestFrame(22, "$scm:setInputBoxValue", [0, "first"]),

			RequestFrame(23, "$scm:setInputBoxValue", [0, "second"]),

			RequestFrame(24, "$scm:updateSourceControl", [
				0,

				{ contextValue: "scm", count: 1 },
			]),

			RequestFrame(25, "$scm:updateSourceControl", [0, { count: 2 }]),

			RequestFrame(26, "$scm:onDidChangeArtifacts", [0, ["old"]]),

			RequestFrame(27, "$scm:onDidChangeArtifacts", [0, ["new"]]),
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed.map(FrameRequestID)).toEqual([20, 22, 24, 26]);

		expect(Relayed.map(FrameMethod)).toEqual([
			"$scm:updateGroup",

			"$scm:setInputBoxValue",

			"$scm:updateSourceControl",

			"$scm:onDidChangeArtifacts",
		]);

		expect(FrameArguments(Relayed[0]!)).toEqual([
			0,

			1,

			{ hideWhenEmpty: true, label: "Changes" },
		]);

		expect(FrameArguments(Relayed[1]!)).toEqual([0, "second"]);

		expect(FrameArguments(Relayed[2]!)).toEqual([
			0,

			{ contextValue: "scm", count: 2 },
		]);

		expect(FrameArguments(Relayed[3]!)).toEqual([0, ["new"]]);

		expect(SCMRelaySnapshot().Body.Coalesced).toBe(4);
	});

	it("relays a single-frame SCM batch with its original bytes unchanged", async () => {
		const Frame = RequestFrame(30, "$scm:setInputBoxPlaceholder", [
			0,

			"Commit message",
		]);

		expect(QueueExtHostReply(Frame)).toBe(true);

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed).toHaveLength(1);

		expect(Relayed[0]).toEqual(Frame);

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				Batches: 1,

				Coalesced: 0,
			},
		});
	});

	it("flushes the pending batch on the bounded trailing window", async () => {
		expect(
			QueueExtHostReply(
				RequestFrame(40, "$scm:updateGroupLabel", [0, 1, "Changes"]),
			),
		).toBe(true);

		expect(Relay).not.toHaveBeenCalled();

		await new Promise((Resolve) =>
			setTimeout(
				Resolve,

				SCMRelayLimits.WindowMilliseconds + 20,
			),
		);

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed).toHaveLength(1);

		expect(FrameMethod(Relayed[0]!)).toBe("$scm:updateGroupLabel");

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 0,

				Batches: 1,
			},
		});
	});

	it("preserves source order across intervening registration, non-SCM frames and distinct keys", async () => {
		const First = RequestFrame(50, "$scm:spliceResourceStates", [
			0,

			[[0, 1]],
		]);

		const Second = RequestFrame(51, "$scm:spliceResourceStates", [
			0,

			[[1, 0]],
		]);

		const Register = RequestFrame(52, "$scm:registerSourceControl", [
			0,

			null,

			"git",

			"Git",

			"file:///w",
		]);

		const Third = RequestFrame(53, "$scm:spliceResourceStates", [
			0,

			[[2, 0]],
		]);

		const Other = RequestFrame(54, "$registerHoverProvider", [
			7,

			{ language: "css" },

			"Hover",
		]);

		const Fourth = RequestFrame(55, "$scm:spliceResourceStates", [
			0,

			[[3, 0]],
		]);

		const OtherProvider = RequestFrame(56, "$scm:spliceResourceStates", [
			1,

			[[0, 0]],
		]);

		const OtherRPCID = RequestFrame(
			57,

			"$scm:spliceResourceStates",

			[1, [[4, 0]]],

			1,

			2,
		);

		for (const Frame of [
			First,

			Second,

			Register,

			Third,

			Other,

			Fourth,

			OtherProvider,

			OtherRPCID,
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed.map(FrameRequestID)).toEqual([
			50,

			52,

			53,

			54,

			55,

			56,

			57,
		]);

		expect(FrameArguments(Relayed[0]!)).toEqual([
			0,

			[
				[0, 1],

				[1, 0],
			],
		]);

		expect(Relayed[1]).toEqual(Register);

		expect(Relayed[2]).toEqual(Third);

		expect(Relayed[3]).toEqual(Other);

		expect(Relayed[4]).toEqual(Fourth);

		expect(Relayed[5]).toEqual(OtherProvider);

		expect(Relayed[6]).toEqual(OtherRPCID);
	});

	it("bounds a batch at MaxBatchFrames and starts a new batch", async () => {
		const Count = SCMRelayLimits.MaxBatchFrames + 1;

		for (let Index = 0; Index < Count; Index += 1) {
			expect(
				QueueExtHostReply(
					RequestFrame(
						100 + Index,

						"$scm:spliceResourceStates",

						[0, [[Index, 0]]],
					),
				),
			).toBe(true);
		}

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 1,

				Batches: 1,

				Coalesced: SCMRelayLimits.MaxBatchFrames - 1,
			},
		});

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed).toHaveLength(2);

		expect(FrameRequestID(Relayed[0]!)).toBe(100);

		expect(FrameRequestID(Relayed[1]!)).toBe(
			100 + SCMRelayLimits.MaxBatchFrames,
		);

		const FirstSplices = FrameArguments(Relayed[0]!)[1] as unknown[];

		const SecondSplices = FrameArguments(Relayed[1]!)[1] as unknown[];

		expect(FirstSplices).toHaveLength(SCMRelayLimits.MaxBatchFrames);

		expect(SecondSplices).toHaveLength(1);

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				Batches: 2,

				Coalesced: SCMRelayLimits.MaxBatchFrames - 1,
			},
		});
	});

	it("never folds cancellation-bearing, mixed-argument, or Cancel frames and flushes first", async () => {
		const First = RequestFrame(60, "$scm:spliceResourceStates", [
			0,

			[[0, 1]],
		]);

		const WithCancellation = RequestFrame(
			61,

			"$scm:spliceResourceStates",

			[0, [[1, 0]]],

			2,
		);

		const Second = RequestFrame(62, "$scm:spliceResourceStates", [
			0,

			[[2, 0]],
		]);

		const Mixed = MixedFrame(63, "$scm:spliceResourceStates", [
			0,

			[[3, 0]],
		]);

		const Third = RequestFrame(64, "$scm:spliceResourceStates", [
			0,

			[[4, 0]],
		]);

		const Cancel = ControlFrame(6, 64);

		for (const Frame of [
			First,

			WithCancellation,

			Second,

			Mixed,

			Third,

			Cancel,
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed.map(FrameRequestID)).toEqual([60, 61, 62, 63, 64, 64]);

		expect(Relayed[0]).toEqual(First);

		expect(Relayed[1]).toEqual(WithCancellation);

		expect(Relayed[2]).toEqual(Second);

		expect(Relayed[3]).toEqual(Mixed);

		expect(Relayed[4]).toEqual(Third);

		expect(Relayed[5]).toEqual(Cancel);

		expect(SCMRelaySnapshot().Body.Coalesced).toBe(0);
	});

	it("resets the pending batch and counters at an ext-host session boundary", () => {
		const Sink = { OnData: () => undefined, Send: () => undefined };

		AttachExtHost(Sink);

		expect(
			QueueExtHostReply(
				RequestFrame(900, "$scm:updateGroup", [0, 1, { label: "z" }]),
			),
		).toBe(true);

		expect(SCMRelaySnapshot().Body.BatchFrames).toBe(1);

		DetachExtHost(Sink);

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 0,

				Batches: 0,

				Coalesced: 0,

				PendingRelayFrames: 0,

				Refused: 0,
			},
		});

		FlushSCMRelayBatch();

		expect(Relay).not.toHaveBeenCalled();
	});
});

describe("SCM raw-relay reply fan-out", () => {
	it("fans a renderer reply out to every folded request and settles each pending wait", async () => {
		const Base = BeginPending(700, "$scm:updateGroup", [
			0,

			1,

			{ hideWhenEmpty: false },
		]);

		const FoldedA = BeginPending(701, "$scm:updateGroup", [
			0,

			1,

			{ label: "Changes" },
		]);

		const FoldedB = BeginPending(702, "$scm:updateGroup", [
			0,

			1,

			{ hideWhenEmpty: true },
		]);

		for (const Frame of [
			RequestFrame(700, "$scm:updateGroup", [
				0,

				1,

				{ hideWhenEmpty: false },
			]),

			RequestFrame(701, "$scm:updateGroup", [0, 1, { label: "Changes" }]),

			RequestFrame(702, "$scm:updateGroup", [
				0,

				1,

				{ hideWhenEmpty: true },
			]),
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		FlushSCMRelayBatch();

		await FlushRelay();

		const Relayed = RelayedFrames();

		expect(Relayed).toHaveLength(1);

		expect(FrameRequestID(Relayed[0]!)).toBe(700);

		expect(FrameArguments(Relayed[0]!)).toEqual([
			0,

			1,

			{ hideWhenEmpty: true, label: "Changes" },
		]);

		const Reply = ControlFrame(7, 700);

		expect(SendToExtHost(Reply)).toBe(true);

		expect(Delivered.map(FrameRequestID)).toEqual([700, 701, 702]);

		expect(Delivered[0]).toEqual(Reply);

		expect(Delivered[1]).toEqual(PatchExtHostFrameRequestID(Reply, 701));

		expect(Delivered[2]).toEqual(PatchExtHostFrameRequestID(Reply, 702));

		await expect(Base).resolves.toBeUndefined();

		await expect(FoldedA).resolves.toBeUndefined();

		await expect(FoldedB).resolves.toBeUndefined();

		expect(SCMRelaySnapshot().Body.FannedOutReplies).toBe(2);

		for (const RequestID of [700, 701, 702]) {
			expect(ShouldSuppressCocoonReply(ControlFrame(7, RequestID))).toBe(
				true,
			);

			expect(ShouldSuppressCocoonReply(ControlFrame(7, RequestID))).toBe(
				false,
			);
		}

		expect(ReplyState.Pending.size).toBe(0);

		expect(ReplyState.Folded.size).toBe(0);
	});

	it("fans a renderer error reply out with each folded request's own envelope", async () => {
		const Base = BeginPending(710, "$scm:setInputBoxValue", [0, "a"]);

		const Folded = BeginPending(711, "$scm:setInputBoxValue", [0, "b"]);

		for (const Frame of [
			RequestFrame(710, "$scm:setInputBoxValue", [0, "a"]),

			RequestFrame(711, "$scm:setInputBoxValue", [0, "b"]),
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		FlushSCMRelayBatch();

		await FlushRelay();

		const Reply = ReplyJSONFrame(11, 710, {
			$isError: true,

			code: "common.rpc.handler-failed",

			message: "scm boom",

			name: "Error",

			stack: "",
		});

		expect(SendToExtHost(Reply)).toBe(true);

		expect(Delivered.map(FrameRequestID)).toEqual([710, 711]);

		await expect(Base).rejects.toMatchObject({
			code: "common.rpc.handler-failed",

			message: "scm boom",
		});

		await expect(Folded).rejects.toMatchObject({
			code: "common.rpc.handler-failed",

			message: "scm boom",
		});

		expect(SCMRelaySnapshot().Body.FannedOutReplies).toBe(1);
	});

	it("drops a duplicate base reply while still fanning out to folded waits", async () => {
		const Base = BeginPending(720, "$scm:updateGroup", [
			0,

			1,

			{ label: "a" },
		]);

		const Folded = BeginPending(721, "$scm:updateGroup", [
			0,

			1,

			{ label: "b" },
		]);

		for (const Frame of [
			RequestFrame(720, "$scm:updateGroup", [0, 1, { label: "a" }]),

			RequestFrame(721, "$scm:updateGroup", [0, 1, { label: "b" }]),
		]) {
			expect(QueueExtHostReply(Frame)).toBe(true);
		}

		FlushSCMRelayBatch();

		await FlushRelay();

		expect(CancelExtHostRequest(720)).toBe(true);

		await expect(Base).rejects.toMatchObject({
			code: "common.transport.cancelled",

			name: "Canceled",
		});

		PruneReplyState();

		expect(ReplyState.Folded.has(720)).toBe(true);

		const Reply = ControlFrame(7, 720);

		expect(SendToExtHost(Reply)).toBe(true);

		expect(Delivered.map(FrameRequestID)).toEqual([721]);

		expect(Delivered[0]).toEqual(PatchExtHostFrameRequestID(Reply, 721));

		await expect(Folded).resolves.toBeUndefined();

		expect(SCMRelaySnapshot().Body.FannedOutReplies).toBe(1);
	});

	it("cancels a stale-generation folded wait instead of fanning out", () => {
		const Route = ResolveReplyRoute(SCM, "$scm:updateGroup");

		const Settle = vi.fn();

		const Cancel = vi.fn();

		ReplyState.Pending.set(730, {
			Cancel,

			Generation: ReplyState.Generation - 1,

			Method: "$scm:updateGroup",

			RequestID: 730,

			Route,

			Settle,

			Surface: SCM,

			Wire: "updateGroup",
		});

		ReplyState.Folded.set(729, [730]);

		const Decision = RouteRendererFrame(ControlFrame(7, 729));

		expect(Decision.Forward).toBe(true);

		expect(Decision.Extras).toBeUndefined();

		expect(Settle).not.toHaveBeenCalled();

		expect(Cancel).toHaveBeenCalledTimes(1);

		expect(Cancel.mock.calls[0]![0]).toMatchObject({
			code: "common.transport.unavailable",

			message: expect.stringContaining("StaleGeneration"),
		});

		expect(ReplyState.Pending.has(730)).toBe(false);
	});
});

describe("SCM raw-relay backpressure", () => {
	it("refuses SCM relay overflow explicitly and cancels its pending renderer wait", async () => {
		const Log = vi.spyOn(console, "error").mockImplementation(() => {});

		let Release!: () => void;

		const Gate = new Promise<void>((Resolve) => {
			Release = Resolve;
		});

		Relay.mockImplementation(() => Gate);

		const Filler = RequestFrame(
			1,

			"$registerDocumentSymbolProvider",

			[1, ["css"], "CSS"],
		);

		for (
			let Index = 0;
			Index < SCMRelayLimits.MaxPendingRelayFrames;
			Index += 1
		) {
			expect(QueueExtHostReply(Filler)).toBe(true);
		}

		expect(SCMRelaySnapshot().Body.PendingRelayFrames).toBe(
			SCMRelayLimits.MaxPendingRelayFrames,
		);

		const Pending = BeginPending(800, "$scm:updateGroup", [
			0,

			1,

			{ label: "x" },
		]);

		expect(
			QueueExtHostReply(
				RequestFrame(800, "$scm:updateGroup", [0, 1, { label: "x" }]),
			),
		).toBe(false);

		await expect(Pending).rejects.toMatchObject({
			code: "common.transport.unavailable",

			message: expect.stringContaining(
				"Cocoon:SCMRelay:Backpressure:queue_full:$scm:updateGroup",
			),
		});

		expect(SCMRelaySnapshot()).toMatchObject({
			Body: {
				BatchFrames: 0,

				Coalesced: 0,

				Refused: 1,
			},
		});

		Release();

		await State.ReplyQueue;

		await FlushRelay();

		expect(Relay).toHaveBeenCalledTimes(
			SCMRelayLimits.MaxPendingRelayFrames,
		);

		expect(SCMRelaySnapshot().Body.PendingRelayFrames).toBe(0);

		expect(Log).toHaveBeenCalledWith(
			"[cocoon] refused SCM ext-host frame:",

			expect.stringContaining("Cocoon:SCMRelay:Backpressure:queue_full"),
		);
	});

	it("writes a synthetic error reply when a refused SCM frame has no pending wait", async () => {
		const Log = vi.spyOn(console, "error").mockImplementation(() => {});

		let Release!: () => void;

		const Gate = new Promise<void>((Resolve) => {
			Release = Resolve;
		});

		Relay.mockImplementation(() => Gate);

		const Filler = RequestFrame(
			1,

			"$registerDocumentSymbolProvider",

			[1, ["css"], "CSS"],
		);

		for (
			let Index = 0;
			Index < SCMRelayLimits.MaxPendingRelayFrames;
			Index += 1
		) {
			expect(QueueExtHostReply(Filler)).toBe(true);
		}

		expect(
			QueueExtHostReply(
				RequestFrame(810, "$scm:updateGroup", [0, 1, { label: "y" }]),
			),
		).toBe(false);

		expect(Delivered).toHaveLength(1);

		const Validated = ValidateExtHostFrame(Delivered[0]!);

		expect(Validated.Accept).toBe(true);

		if (Validated.Accept && Validated.Frame.Body.Kind === "ReplyErrError") {
			expect(Validated.Frame).toMatchObject({
				Kind: "ReplyErrError",

				MessageType: 11,

				RequestID: 810,
			});

			expect(Validated.Frame.Body.Value).toMatchObject({
				$isError: true,

				message: expect.stringContaining(
					"Cocoon:SCMRelay:Backpressure:queue_full:$scm:updateGroup",
				),
			});
		}

		expect(SCMRelaySnapshot().Body.Refused).toBe(1);

		expect(Log).toHaveBeenCalledWith(
			"[cocoon] refused SCM ext-host frame:",

			expect.stringContaining("Cocoon:SCMRelay:Backpressure:queue_full"),
		);

		Release();

		await State.ReplyQueue;
	});
});
