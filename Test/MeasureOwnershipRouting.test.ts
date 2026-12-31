/**
 * # Cocoon/Test/MeasureOwnershipRouting.test.ts: ownership-routing counters and per-frame work reductions.
 *
 * @module Test/MeasureOwnershipRouting
 *
 * ## Contract
 *
 * - A representative ext-host session (`AttachExtHost` sink, ext-host raw frames
 *   through the sink's `OnData`, MainContext calls through the registered
 *   source handler) records every `ReplyRoutingSnapshot().Ownership` counter:
 *   stock-owned frames relay raw (`RawRelayedFrames`), withheld frames are not
 *   relayed (`WithheldFrames`), stock-owned calls with a renderer sink answer
 *   without Mountain (`StockShortCircuitedCalls`, never
 *   `MountainForwardedCalls`), stock-owned AwaitRenderer calls without a
 *   renderer sink are refused (`NoRendererRefusals`, never
 *   `MountainForwardedCalls`), and Mountain-owned/non-MainThread calls forward
 *   to Mountain (`MountainForwardedCalls`).
 * - Each ext-host frame is validated once by `QueueExtHostReply`; the ownership
 *   filter decides from the already-validated frame without a second
 *   `ValidateExtHostFrame` call.
 * - Each MainThread call resolves one reply route at the source handler and
 *   `CreateRelay` reuses it without resolving again; a direct `CreateRelay`
 *   call resolves once from the same generated contract.
 * - `SendToExtHost` inspects only `$acceptDocumentsAndEditorsDelta` frames and
 *   validates a delta frame once per delivered frame (including an empty
 *   delta).
 * - `MUST` restore the environment and detach every ext-host sink after each
 *   test.
 *
 * ## Limits
 *
 * - Unit/in-process observation with mocked Mountain notification/relay
 *   submission; it records relative message counts and per-frame call counts,
 *   not wall-clock timings (the existing `Latency.test.ts` owner covers the
 *   round-trip budget gate).
 */

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";

import Classify from "../Source/Protocol/MainContext/Function/Classify.js";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
	ShouldRelayValidatedExtHostFrame,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import { CreateRelay } from "../Source/Protocol/Relay.js";

import {
	BeginExtHostRequest,
	RegisterExtHostShape,
	ReplyRoutingSnapshot,
	ResetReplyRouting,
	ResolveReplyRoute,
	RouteRendererFrame,
	SetRendererRelayAvailable,
	WithExtHostRequest,
} from "../Source/Protocol/Reply.js";

import ResolveReplyRouteModule from "../Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.js";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import MarkExtHostReady from "../Source/Protocol/Server/Function/ExtHost/MarkExtHostReady.js";

import SendToExtHost from "../Source/Protocol/Server/Function/ExtHost/SendToExtHost.js";

import QueueExtHostReply from "../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

import State from "../Source/Protocol/Server/Value/State.js";

import ValidateExtHostFrame from "../Source/Protocol/Validation/ValidateExtHostFrame.js";

const { Relay, Submit } = vi.hoisted(() => ({
	Relay: vi.fn(async () => {}),

	Submit: vi.fn(async () => ({ ok: true })),
}));

vi.mock(
	"../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",

	() => ({ default: (...Arguments: unknown[]) => Relay(...Arguments) }),
);

vi.mock("../Source/Protocol/Relay/Function/Flow/Shared.js", () => ({
	default: () => ({ Submit }),
}));

vi.mock(
	"../Source/Protocol/Validation/ValidateExtHostFrame.js",

	async (ImportOriginal) => {
		const Actual =
			await ImportOriginal<
				typeof import("../Source/Protocol/Validation/ValidateExtHostFrame.js")
			>();

		return { ...Actual, default: vi.fn(Actual.default) };
	},
);

vi.mock(
	"../Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.js",

	async (ImportOriginal) => {
		const Actual =
			await ImportOriginal<
				typeof import("../Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.js")
			>();

		return { ...Actual, default: vi.fn(Actual.default) };
	},
);

const ValidateSpy = vi.mocked(ValidateExtHostFrame);

const ResolveSpy = vi.mocked(ResolveReplyRouteModule);

const SavedEnvironment = new Map<string, string | undefined>();

const SetEnvironment = (Key: string, Value: string | undefined): void => {
	if (!SavedEnvironment.has(Key)) SavedEnvironment.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
};

const Flush = async (): Promise<void> => {
	await State.ReplyQueue;

	for (let Index = 0; Index < 8; Index++) await Promise.resolve();
};

/** Builds one simple-JSON RPCProtocol request frame with a chosen rpcId. */
function RequestFrame(
	Method: string,

	Arguments: unknown[],

	RPCID: number,

	RequestID: number,
): Uint8Array {
	const MethodBytes = new TextEncoder().encode(Method);

	const ArgsBytes = new TextEncoder().encode(JSON.stringify(Arguments));

	const ArgsOffset = 7 + MethodBytes.length;

	const Frame = new Uint8Array(ArgsOffset + 4 + ArgsBytes.length);

	Frame[0] = 1;

	new DataView(Frame.buffer).setUint32(1, RequestID, false);

	Frame[5] = RPCID;

	Frame[6] = MethodBytes.length;

	Frame.set(MethodBytes, 7);

	new DataView(Frame.buffer).setUint32(ArgsOffset, ArgsBytes.length, false);

	Frame.set(ArgsBytes, ArgsOffset + 4);

	return Frame;
}

/** Builds one RPCProtocol `ReplyOKJSON` frame (type 9). */
function ReplyOKJSONFrame(RequestID: number, Value: unknown): Uint8Array {
	const Text = Buffer.from(JSON.stringify(Value), "utf8");

	const Header = Buffer.alloc(9);

	Header[0] = 9;

	Header.writeUInt32BE(RequestID, 1);

	Header.writeUInt32BE(Text.length, 5);

	return Uint8Array.from(Buffer.concat([Header, Text]));
}

/** Builds one renderer `$acceptDocumentsAndEditorsDelta` request frame. */
function DocumentDeltaFrame(
	Added: string[],

	Removed: string[] = [],
): Uint8Array {
	return RequestFrame(
		"$acceptDocumentsAndEditorsDelta",

		[
			{
				addedDocuments: Added.map((URI) => ({ uri: URI })),

				removedDocuments: Removed,
			},
		],

		1,

		77,
	);
}

interface CapturedSink {
	readonly Sink: {
		OnData: (Next: (Bytes: Uint8Array) => void) => void;

		Send: (Bytes: Uint8Array) => void;
	};

	OnData(): (Bytes: Uint8Array) => void;

	Frames(): Uint8Array[];
}

function CreateSink(): CapturedSink {
	const Frames: Uint8Array[] = [];

	let Handler: ((Bytes: Uint8Array) => void) | undefined;

	return {
		Frames: () => Frames,

		OnData: () => Handler!,

		Sink: {
			OnData: (Next) => {
				Handler = Next;
			},

			Send: (Bytes) => {
				Frames.push(Uint8Array.from(Bytes));
			},
		},
	};
}

const SetForwardingEnvironment = (): void => {
	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	SetEnvironment("MOUNTAIN_TLS_CA", undefined);

	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	SetEnvironment("LandRoute", undefined);
};

beforeEach(() => {
	Relay.mockClear();

	Submit.mockClear();

	ValidateSpy.mockClear();

	ResolveSpy.mockClear();

	State.ReplyQueue = Promise.resolve();

	State.LastReplyError = "";

	ResetReplyRouting();

	SetRendererRelayAvailable(false);

	ResetSuppressedExtHostHandles();
});

afterAll(() => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}
});

describe("ownership-routing measurement", () => {
	it("records counters and message counts for a representative ext-host session", async () => {
		SetForwardingEnvironment();

		const MainContext = {
			ExtHostLanguageFeaturesShape: {
				nid: 13,

				sid: "ExtHostLanguageFeaturesShape",
			},

			MainThreadCommandsShape: {
				nid: 12,

				sid: "MainThreadCommandsShape",
			},

			MainThreadDiagnosticsShape: {
				nid: 14,

				sid: "MainThreadDiagnosticsShape",
			},

			MainThreadLanguageFeaturesShape: {
				nid: 10,

				sid: "MainThreadLanguageFeaturesShape",
			},

			MainThreadStatusBarShape: {
				nid: 11,

				sid: "MainThreadStatusBarShape",
			},
		};

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" &&
			Method === "$provideHover"
				? {
						Evidence: "synthetic:relay",

						Kind: "Relay" as const,

						Method: "$provideHover",

						Reason: "Cocoon:MainContext:Relay:ExtHostRPC/ExtHostLanguageFeaturesShape/$provideHover",

						Shape: "ExtHostLanguageFeaturesShape",

						Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",
					}
				: Classify(Name, Method);

		const Registered = new Map<number, any>();

		const Hook = CreateRelay({ Timeout: 1000 });

		RegisterMainContext(
			{
				set(Identifier: { nid: number }, Handler: any) {
					Registered.set(Identifier.nid, Handler);

					return Handler;
				},
			},

			MainContext,

			NewLedger(),

			Hook,

			undefined,

			RelayClassifier,
		);

		const Capture = CreateSink();

		AttachExtHost(Capture.Sink);

		try {
			const OnData = Capture.OnData();

			OnData(
				RequestFrame(
					"$registerDocumentSymbolProvider",

					[20, ["css"], "CSS"],

					10,

					20,
				),
			);

			OnData(RequestFrame("$changeMany", ["css", []], 14, 21));

			OnData(RequestFrame("$setEntry", [{ id: "a" }, "a", 0], 11, 22));

			OnData(RequestFrame("$provideHover", [1, {}], 13, 23));

			await Flush();

			expect(Relay).toHaveBeenCalledTimes(3);

			expect(Relay.mock.calls.map(([Method]) => Method)).toEqual([
				"extensionHostMessage",

				"extensionHostMessage",

				"extensionHostMessage",
			]);

			await expect(
				Registered.get(11).$setEntry({ id: "b" }, "b", 0),
			).resolves.toBeUndefined();

			const Pending = WithExtHostRequest(
				BeginExtHostRequest(
					500,

					1,

					"$executeCommand",

					12,

					"MainThreadCommandsShape",
				),

				() => Registered.get(12).$executeCommand("cmd"),
			);

			RouteRendererFrame(ReplyOKJSONFrame(500, true)).Complete?.();

			await expect(Pending).resolves.toBe(true);

			await expect(
				Registered.get(13).$provideHover(1, {}),
			).resolves.toEqual({
				ok: true,
			});

			expect(Submit).toHaveBeenCalledTimes(1);

			expect((ReplyRoutingSnapshot() as any).Ownership).toEqual({
				MountainForwardedCalls: 1,

				NoRendererRefusals: 0,

				RawRelayedFrames: 3,

				StockShortCircuitedCalls: 2,

				WithheldFrames: 1,
			});

			// Without a renderer sink the same stock AwaitRenderer row is refused
			// with a typed NoRendererSink error and never forwarded to Mountain.
			SetRendererRelayAvailable(false);

			await expect(
				WithExtHostRequest(
					BeginExtHostRequest(
						501,

						1,

						"$executeCommand",

						12,

						"MainThreadCommandsShape",
					),

					() => Registered.get(12).$executeCommand("cmd"),
				),
			).rejects.toMatchObject({
				code: "common.transport.unavailable",

				message:
					"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
			});

			expect(Submit).toHaveBeenCalledTimes(1);

			expect((ReplyRoutingSnapshot() as any).Ownership).toEqual({
				MountainForwardedCalls: 1,

				NoRendererRefusals: 1,

				RawRelayedFrames: 3,

				StockShortCircuitedCalls: 2,

				WithheldFrames: 1,
			});
		} finally {
			DetachExtHost(Capture.Sink);
		}
	});

	it("validates each ext-host frame once and decides from the validated frame", async () => {
		RegisterExtHostShape({
			ExtHostLanguageFeaturesShape: { nid: 13 },

			MainThreadStatusBarShape: { nid: 11 },
		} as any);

		const Log = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			for (const Frame of [
				RequestFrame("$setEntry", [{ id: "a" }, "a", 0], 11, 30),

				RequestFrame("$provideHover", [1, {}], 13, 31),

				new Uint8Array([7, 1]),
			]) {
				const Before = ValidateSpy.mock.calls.length;

				QueueExtHostReply(Frame);

				expect(ValidateSpy.mock.calls.length - Before).toBe(1);
			}

			await Flush();

			// Only the stock raw-relayed frame reaches the renderer relay.
			expect(Relay).toHaveBeenCalledTimes(1);

			const Validated = ValidateExtHostFrame(
				RequestFrame("$setEntry", [{ id: "b" }, "b", 0], 11, 32),
			);

			const Calls = ValidateSpy.mock.calls.length;

			expect(ShouldRelayValidatedExtHostFrame(Validated)).toBe(true);

			expect(ValidateSpy.mock.calls.length).toBe(Calls);

			expect(
				ShouldRelayExtHostFrame(
					RequestFrame("$setEntry", [{ id: "c" }, "c", 0], 11, 33),
				),
			).toBe(true);
		} finally {
			Log.mockRestore();
		}
	});

	it("resolves one reply route per MainThread call and reuses it in CreateRelay", async () => {
		SetForwardingEnvironment();

		const Registered = new Map<number, any>();

		const Hook = CreateRelay({ Timeout: 1000 });

		RegisterMainContext(
			{
				set(Identifier: { nid: number }, Handler: any) {
					Registered.set(Identifier.nid, Handler);

					return Handler;
				},
			},

			{
				MainThreadCommandsShape: {
					nid: 12,

					sid: "MainThreadCommandsShape",
				},

				MainThreadStatusBarShape: {
					nid: 11,

					sid: "MainThreadStatusBarShape",
				},
			},

			NewLedger(),

			Hook,
		);

		const Capture = CreateSink();

		AttachExtHost(Capture.Sink);

		try {
			ResolveSpy.mockClear();

			await Registered.get(11).$setEntry({ id: "a" }, "a", 0);

			expect(ResolveSpy).toHaveBeenCalledTimes(1);

			expect(Submit).not.toHaveBeenCalled();

			ResolveSpy.mockClear();

			const Pending = WithExtHostRequest(
				BeginExtHostRequest(
					600,

					1,

					"$executeCommand",

					12,

					"MainThreadCommandsShape",
				),

				() => Registered.get(12).$executeCommand("cmd"),
			);

			expect(ResolveSpy).toHaveBeenCalledTimes(1);

			RouteRendererFrame(ReplyOKJSONFrame(600, true)).Complete?.();

			await expect(Pending).resolves.toBe(true);

			expect(Submit).not.toHaveBeenCalled();

			SetRendererRelayAvailable(false);

			ResolveSpy.mockClear();

			await expect(
				WithExtHostRequest(
					BeginExtHostRequest(
						601,

						1,

						"$executeCommand",

						12,

						"MainThreadCommandsShape",
					),

					() => Registered.get(12).$executeCommand("cmd"),
				),
			).rejects.toMatchObject({
				code: "common.transport.unavailable",

				message:
					"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
			});

			expect(ResolveSpy).toHaveBeenCalledTimes(1);

			expect(Submit).not.toHaveBeenCalled();

			ResolveSpy.mockClear();

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					["cmd"],
				),
			).rejects.toMatchObject({
				code: "common.transport.unavailable",

				message:
					"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
			});

			expect(ResolveSpy).toHaveBeenCalledTimes(1);

			expect(Submit).not.toHaveBeenCalled();

			expect(
				(ReplyRoutingSnapshot() as any).Ownership.NoRendererRefusals,
			).toBe(2);
		} finally {
			DetachExtHost(Capture.Sink);
		}
	});

	it("inspects only document delta frames once per delivered frame", () => {
		const Capture = CreateSink();

		AttachExtHost(Capture.Sink);

		MarkExtHostReady();

		try {
			expect(
				SendToExtHost(RequestFrame("$acceptModelAdded", [1], 1, 70)),
			).toBe(true);

			expect(ValidateSpy).not.toHaveBeenCalled();

			expect(SendToExtHost(DocumentDeltaFrame(["file:///a.ts"]))).toBe(
				true,
			);

			expect(ValidateSpy).toHaveBeenCalledTimes(1);

			expect(SendToExtHost(DocumentDeltaFrame([]))).toBe(true);

			expect(ValidateSpy).toHaveBeenCalledTimes(2);

			expect(Capture.Frames()).toHaveLength(3);
		} finally {
			DetachExtHost(Capture.Sink);
		}
	});
});
