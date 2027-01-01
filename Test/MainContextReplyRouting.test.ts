/**
 * # Cocoon/Test/MainContextReplyRouting.test.ts: typed reply routing, single settlement, timeout, cancellation and error propagation.
 */

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";
import { Origin } from "@codeeditorland/common/Target/Function/Origin.js";
import { SurfaceDescriptorRows } from "@codeeditorland/wind/Target/Transport/Generated/SurfaceDescriptor.js";
import { afterEach, describe, expect, it } from "vitest";

import {
	HasNoRendererSinkPolicy,
	NoRendererSinkRouteOf,
	ResolveCommandRoutePolicy,
} from "../Source/Command.js";
import { MainThreadMethodRows } from "../Source/Protocol/Generated/MainThreadProtocol.js";
import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";
import ShouldRelayExtHostFrame from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";
import {
	BeginExtHostRequest,
	CancelExtHostRequest,
	CreateReplyError,
	CurrentExtHostRequest,
	DecodeRendererReply,
	ReplyRoutingSnapshot,
	ResetReplyRouting,
	ResolveReplyDisposition,
	ResolveReplyRoute,
	RouteExtHostFrame,
	RouteRendererFrame,
	SetRendererRelayAvailable,
	ShouldSuppressCocoonReply,
	WithExtHostRequest,
} from "../Source/Protocol/Reply.js";
import SendToExtHost from "../Source/Protocol/Server/Function/ExtHost/SendToExtHost.js";
import ServerState from "../Source/Protocol/Server/Value/State.js";
import ValidateExtHostFrame from "../Source/Protocol/Validation/ValidateExtHostFrame.js";

const DebugSurface = "ExtHostRPC/MainThreadDebugServiceShape";

const WriteUInt32 = (
	Bytes: Uint8Array,

	Offset: number,

	Value: number,
): void => {
	Bytes[Offset] = (Value >>> 24) & 0xff;

	Bytes[Offset + 1] = (Value >>> 16) & 0xff;

	Bytes[Offset + 2] = (Value >>> 8) & 0xff;

	Bytes[Offset + 3] = Value & 0xff;
};

const RequestFrame = (
	RequestID: number,

	RPCID: number,

	Method: string,

	Arguments: unknown[] = [],
): Uint8Array => {
	const MethodBytes = Buffer.from(Method, "utf8");

	const ArgumentBytes = Buffer.from(JSON.stringify(Arguments), "utf8");

	const Bytes = new Uint8Array(
		5 + 1 + 1 + MethodBytes.length + 4 + ArgumentBytes.length,
	);

	Bytes[0] = 1;

	WriteUInt32(Bytes, 1, RequestID);

	Bytes[5] = RPCID;

	Bytes[6] = MethodBytes.length;

	Bytes.set(MethodBytes, 7);

	const Offset = 7 + MethodBytes.length;

	WriteUInt32(Bytes, Offset, ArgumentBytes.length);

	Bytes.set(ArgumentBytes, Offset + 4);

	return Bytes;
};

const ReplyFrame = (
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

const ReplyOKJSONFrame = (RequestID: number, Value: unknown): Uint8Array =>
	ReplyFrame(9, RequestID, Value);

const ReplyErrFrame = (RequestID: number, Value: unknown): Uint8Array =>
	ReplyFrame(11, RequestID, Value);

const RegisterDeferred = (
	RelayCalls: Array<[string, string, any[]]>,
): Map<number, any> => {
	const Registered = new Map<number, any>();

	SetRendererRelayAvailable(true);

	RegisterMainContext(
		{
			set(Identifier: { nid: number }, Handler: any) {
				Registered.set(Identifier.nid, Handler);

				return Handler;
			},
		},

		{
			MainThreadDebugServiceShape: {
				nid: 7,
				sid: "MainThreadDebugServiceShape",
			},
		},

		NewLedger(),

		(Surface: string, Method: string, Arguments: any[]) => {
			RelayCalls.push([Surface, Method, Arguments]);

			return Promise.resolve(undefined);
		},

		undefined,
	);

	return Registered;
};

const StartPending = (
	Handler: any,

	RequestID: number,

	Method: string,

	Arguments: unknown[] = [],
): Promise<unknown> =>
	WithExtHostRequest(
		BeginExtHostRequest(
			RequestID,

			1,

			Method,

			7,

			"MainThreadDebugServiceShape",
		),

		() => Handler[Method](...Arguments),
	);

describe("MainContext typed reply routing", () => {
	afterEach(() => {
		SetRendererRelayAvailable(false);
	});

	it("exposes request correlation during dispatch and clears it afterwards", () => {
		let Seen: ReturnType<typeof CurrentExtHostRequest>;

		RouteExtHostFrame(RequestFrame(77, 7, "$startDebugging"), () => {
			Seen = CurrentExtHostRequest();
		});

		expect(Seen).toMatchObject({
			Generation: expect.any(Number),

			MessageType: 1,

			Method: "$startDebugging",

			RPCID: 7,

			RequestID: 77,
		});

		expect(CurrentExtHostRequest()).toBeUndefined();
	});

	it("forwards the raw renderer reply through SendToExtHost and suppresses Cocoon's duplicate reply", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		const RelayCalls: Array<[string, string, any[]]> = [];

		const Pending = StartPending(
			RegisterDeferred(RelayCalls).get(7),

			101,

			"$startDebugging",

			[undefined, { type: "node" }, {}],
		);

		expect(RelayCalls).toHaveLength(0);

		expect(ReplyRoutingSnapshot()["Pending"]).toHaveLength(1);

		const PreviousExtHost = ServerState.ExtHost;

		const PreviousReady = ServerState.ExtHostReady;

		const PreviousFrames = ServerState.PendingExtHostFrames;

		const PreviousBytes = ServerState.PendingExtHostBytes;

		const Delivered: Uint8Array[] = [];

		try {
			ServerState.ExtHost = {
				OnData: () => undefined,

				Send: (Bytes: Uint8Array) => {
					Delivered.push(Bytes);
				},
			};

			ServerState.ExtHostReady = true;

			ServerState.PendingExtHostFrames = [];

			ServerState.PendingExtHostBytes = 0;

			const RawReply = ReplyOKJSONFrame(101, true);

			expect(SendToExtHost(RawReply)).toBe(true);

			expect(Delivered).toHaveLength(1);

			expect(Delivered[0]).toBe(RawReply);

			await expect(Pending).resolves.toBe(true);

			expect(ShouldSuppressCocoonReply(ReplyOKJSONFrame(101, true))).toBe(
				true,
			);

			expect(ShouldSuppressCocoonReply(ReplyOKJSONFrame(101, true))).toBe(
				false,
			);
		} finally {
			ServerState.ExtHost = PreviousExtHost;

			ServerState.ExtHostReady = PreviousReady;

			ServerState.PendingExtHostFrames = PreviousFrames;

			ServerState.PendingExtHostBytes = PreviousBytes;
		}
	});

	it("drops a duplicate renderer reply for a request whose reply Cocoon owns", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		BeginExtHostRequest(106, 1, "$updateSourceControl", 7);

		const Decision = RouteRendererFrame(ReplyOKJSONFrame(106, 1));

		expect(Decision.Forward).toBe(false);

		expect(Decision.Consumed).toBe("Duplicate");

		const PreviousExtHost = ServerState.ExtHost;

		const PreviousReady = ServerState.ExtHostReady;

		const Delivered: Uint8Array[] = [];

		try {
			ServerState.ExtHost = {
				OnData: () => undefined,

				Send: (Bytes: Uint8Array) => {
					Delivered.push(Bytes);
				},
			};

			ServerState.ExtHostReady = true;

			expect(SendToExtHost(ReplyOKJSONFrame(106, 1))).toBe(true);

			expect(Delivered).toHaveLength(0);
		} finally {
			ServerState.ExtHost = PreviousExtHost;

			ServerState.ExtHostReady = PreviousReady;
		}
	});

	it("times out with common.transport.timeout and drops the late renderer reply", async () => {
		const Clock = CreateManualClock();

		ResetReplyRouting({ Clock, TimeoutMs: 100 });

		const Pending = StartPending(
			RegisterDeferred([] satisfies Array<[string, string, any[]]>).get(
				7,
			),

			102,

			"$stopDebugging",

			["session"],
		);

		Clock.Advance(100);

		await expect(Pending).rejects.toMatchObject({
			code: "common.transport.timeout",

			name: "Timeout",
		});

		const Late = RouteRendererFrame(ReplyOKJSONFrame(102, "late"));

		expect(Late.Forward).toBe(false);

		expect(Late.Consumed).toBe("Duplicate");

		expect(ReplyRoutingSnapshot()["Pending"]).toHaveLength(0);
	});

	it("cancels a pending wait from the ext-host cancel frame with common.transport.cancelled", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		const Pending = StartPending(
			RegisterDeferred([] satisfies Array<[string, string, any[]]>).get(
				7,
			),

			103,

			"$customDebugAdapterRequest",

			["session", "request"],
		);

		expect(CancelExtHostRequest(103)).toBe(true);

		await expect(Pending).rejects.toMatchObject({
			code: "common.transport.cancelled",

			name: "Canceled",
		});

		expect(CancelExtHostRequest(103)).toBe(false);
	});

	it("cancels a pending wait from its cancellation token", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		const Registered = RegisterDeferred(
			[] satisfies Array<[string, string, any[]]>,
		);

		const Listeners: Array<() => void> = [];

		const Token = {
			isCancellationRequested: false,

			onCancellationRequested: (Listener: () => void) => {
				Listeners.push(Listener);

				return { dispose: () => undefined };
			},
		};

		const Pending = StartPending(
			Registered.get(7),

			104,

			"$customDebugAdapterRequest",

			["session", "request", Token],
		);

		for (const Listener of Listeners) Listener();

		await expect(Pending).rejects.toMatchObject({
			code: "common.transport.cancelled",

			name: "Canceled",
		});
	});

	it("propagates a typed renderer exception code and message", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		const Pending = StartPending(
			RegisterDeferred([] satisfies Array<[string, string, any[]]>).get(
				7,
			),

			105,

			"$getDebugProtocolBreakpoint",

			["session", "breakpoint"],
		);

		const Decision = RouteRendererFrame(
			ReplyErrFrame(105, {
				$isError: true,

				code: "common.rpc.handler-failed",

				message: "boom",

				name: "Error",

				stack: "",
			}),
		);

		expect(Decision.Forward).toBe(true);

		expect(Decision.Consumed).toBe("Pending");

		Decision.Complete?.();

		await expect(Pending).rejects.toMatchObject({
			code: "common.rpc.handler-failed",

			message: "boom",
		});
	});

	it("rejects pending waits with common.transport.unavailable on session reset and bumps the generation", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		const Generation = ReplyRoutingSnapshot()["Generation"] as number;

		const Pending = StartPending(
			RegisterDeferred([] satisfies Array<[string, string, any[]]>).get(
				7,
			),

			107,

			"$startDebugging",

			[undefined, { type: "node" }, {}],
		);

		ResetReplyRouting();

		await expect(Pending).rejects.toMatchObject({
			code: "common.transport.unavailable",
		});

		const Snapshot = ReplyRoutingSnapshot();

		expect(Snapshot["Generation"]).toBe(Generation + 1);

		expect(Snapshot["Pending"]).toHaveLength(0);
	});

	it("keeps every generated row's reply route consistent", () => {
		const Rows = Object.values(MainThreadMethodRows);

		const Keys = Rows.map((Row) => `${Row.Shape}/${Row.Method}`);

		expect(new Set(Keys).size).toBe(Keys.length);

		for (const Row of Rows) {
			const Route = ResolveReplyRoute(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			expect(Route.Body.RawRelay || Route.Body.MountainForward).toBe(
				true,
			);

			expect(Route.Body.RawRelay && Route.Body.MountainForward).toBe(
				false,
			);

			expect(Route.Body.Register).toBe(Row.Register === true);

			if (Route.Body.StockReply === "AwaitRenderer") {
				expect(Route.Body.RawRelay).toBe(true);

				expect(Route.Body.MountainForward).toBe(false);

				expect(Route.Body.MountainReply).toBe("None");

				expect(Route.Body.Deferred).toBe(true);
			}

			if (Route.Body.Owner === "Mountain") {
				expect(Route.Body.RawRelay).toBe(false);

				expect(Route.Body.MountainForward).toBe(true);

				expect(Route.Body.MountainReply).toBe("RelayResult");

				expect(Route.Body.StockReply).toBe("None");
			}
		}
	});

	it("prefers explicit descriptor contract fields when the generator emits them", () => {
		const Row = SurfaceDescriptorRows.find(
			(Each) =>
				Each.Body.Shape === "MainThreadCommandsShape" &&
				Each.Body.Member === "$executeCommand",
		)! as unknown as { readonly Body: Record<string, unknown> };

		const Saved = new Map<string, unknown>();

		for (const Field of ["Owner", "ReplyPolicy", "Guard", "EffectPolicy"]) {
			Saved.set(Field, Row.Body[Field]);

			if (Field in Row.Body) delete Row.Body[Field];
		}

		try {
			Row.Body["Owner"] = "StockRenderer";

			Row.Body["ReplyPolicy"] = "AwaitRenderer";

			Row.Body["Guard"] = "NativeExtensionHostRPC|Stock";

			Row.Body["EffectPolicy"] = "StockOnly";

			expect(
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",
				),
			).toMatchObject({
				Body: {
					Deferred: true,

					MountainForward: false,

					MountainReply: "None",

					Owner: "StockRenderer",

					RawRelay: true,

					StockReply: "AwaitRenderer",
				},
			});

			Row.Body["Owner"] = "Mountain";

			Row.Body["ReplyPolicy"] = "NoReply";

			expect(
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",
				),
			).toMatchObject({
				Body: {
					Deferred: false,

					MountainForward: true,

					MountainReply: "RelayResult",

					Owner: "Mountain",

					RawRelay: false,

					StockReply: "None",
				},
			});
		} finally {
			for (const [Field, Value] of Saved) {
				if (Value === undefined) delete Row.Body[Field];
				else Row.Body[Field] = Value;
			}
		}
	});

	it("refuses a descriptor row missing explicit contract fields instead of defaulting ownership", () => {
		const Row = SurfaceDescriptorRows.find(
			(Each) =>
				Each.Body.Shape === "MainThreadCommandsShape" &&
				Each.Body.Member === "$executeCommand",
		)! as unknown as { readonly Body: Record<string, unknown> };

		const Saved = Row.Body["Owner"];

		delete Row.Body["Owner"];

		try {
			expect(() =>
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",
				),
			).toThrow(/lacks explicit contract fields/);
		} finally {
			Row.Body["Owner"] = Saved;
		}
	});

	it("refuses generated RefuseNoRenderer renderer-reply rows with a typed NoRendererSink error when no renderer relay is attached", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		SetRendererRelayAvailable(false);

		const Registered = new Map<number, any>();

		const Calls: Array<[string, string, any[]]> = [];

		RegisterMainContext(
			{
				set(Identifier: { nid: number }, Handler: any) {
					Registered.set(Identifier.nid, Handler);

					return Handler;
				},
			},

			{
				MainThreadWindowShape: {
					nid: 8,
					sid: "MainThreadWindowShape",
				},
			},

			NewLedger(),

			(Surface: string, Method: string, Arguments: any[]) => {
				Calls.push([Surface, Method, Arguments]);

				return Promise.resolve("mountain");
			},
		);

		await expect(
			WithExtHostRequest(
				BeginExtHostRequest(
					300,

					1,

					"$openUri",

					8,

					"MainThreadWindowShape",
				),

				() => Registered.get(8).$openUri(),
			),
		).rejects.toMatchObject({
			code: "common.transport.unavailable",

			details: {
				Method: "$openUri",

				Surface: "ExtHostRPC/MainThreadWindowShape",
			},

			message:
				"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadWindowShape/$openUri",
		});

		expect(Calls).toHaveLength(0);

		expect(ReplyRoutingSnapshot()["Pending"]).toHaveLength(0);

		expect(
			(ReplyRoutingSnapshot() as any).Ownership.NoRendererRefusals,
		).toBe(1);

		expect(
			(ReplyRoutingSnapshot() as any).SurfaceMeasurements,
		).toHaveLength(1);

		expect(
			(ReplyRoutingSnapshot() as any).SurfaceMeasurements[0],
		).toMatchObject({
			Body: {
				Count: 1,

				Kind: "MainThreadProtocol",

				Owner: "StockRenderer",

				ReplyPolicy: "RefuseNoRenderer",
			},
		});

		SetRendererRelayAvailable(true);

		const Pending = WithExtHostRequest(
			BeginExtHostRequest(
				301,

				1,

				"$openUri",

				8,

				"MainThreadWindowShape",
			),

			() => Registered.get(8).$openUri(),
		);

		expect(ReplyRoutingSnapshot()["Pending"]).toHaveLength(1);

		RouteRendererFrame(ReplyOKJSONFrame(301, null)).Complete?.();

		await expect(Pending).resolves.toBeNull();

		expect(Calls).toHaveLength(0);

		SetRendererRelayAvailable(false);
	});

	it("refuses renderer-reply rows on a generated no-sink route even with a renderer relay attached", () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 1000 });

		SetRendererRelayAvailable(true);

		try {
			const Route = ResolveReplyRoute(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",
			);

			expect(HasNoRendererSinkPolicy("R3")).toBe(false);

			expect(HasNoRendererSinkPolicy("R23")).toBe(true);

			expect(ResolveReplyDisposition(Route, "R3")).toBe("Answer");

			expect(ResolveReplyDisposition(Route, "R23")).toBe(
				"RefuseNoRenderer",
			);

			const SinkRow = NoRendererSinkRouteOf("R23");

			expect(SinkRow?.Body.Family).toBe("NoRendererSink");

			expect(SinkRow?.Body.ReplyPolicy).toBe("RefuseNoRenderer");

			const Policy = ResolveCommandRoutePolicy(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				Route,

				"R23",
			);

			expect(Policy.Body.Disposition).toBe("RefuseNoRenderer");

			expect(Policy.Body.Policy).toBe("NoRendererSink");

			expect(Policy.Body.PolicyRow).toBe(SinkRow?.NoticeID);

			expect(Policy.Body.Route).toBe("R23");

			expect(Policy.Body.Reason).toBe(
				"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
			);
		} finally {
			SetRendererRelayAvailable(false);
		}
	});

	it("creates typed reply errors with serializable codes", () => {
		const Failure = CreateReplyError(
			"common.transport.timeout",

			"Cocoon:ReplyRouting:Timeout:test",

			{ Surface: "ExtHostRPC/Test" },
		);

		expect(Failure).toBeInstanceOf(Error);

		expect(Failure.name).toBe("Timeout");

		expect(Failure.code).toBe("common.transport.timeout");

		expect(Failure.details).toEqual({ Surface: "ExtHostRPC/Test" });
	});

	it("decodes a renderer reply into a typed envelope with request origin and reply source", () => {
		const Validated = ValidateExtHostFrame(
			ReplyOKJSONFrame(500, { ok: 1 }),
		);

		expect(Validated.Accept).toBe(true);

		if (!Validated.Accept) return;

		const Route = ResolveReplyRoute(
			"ExtHostRPC/MainThreadDebugServiceShape",

			"$startDebugging",
		);

		expect(
			DecodeRendererReply(Validated.Frame, {
				Cancel: () => undefined,

				Generation: 1,

				Method: "$startDebugging",

				RequestID: 500,

				Route,

				Settle: () => undefined,

				Surface: "ExtHostRPC/MainThreadDebugServiceShape",

				Wire: "startDebugging",
			}),
		).toMatchObject({
			Generation: 1,

			Kind: "Result",

			ReplySource: "StockRenderer",

			RequestID: 500,

			RequestOrigin: Origin.ExtHost,

			Route: "StockRenderer",

			Value: { ok: 1 },
		});
	});

	it("withholds the raw frame for a Mountain-owned row and relays a stock-owned row", () => {
		const Row = SurfaceDescriptorRows.find(
			(Each) =>
				Each.Body.Shape === "MainThreadCommandsShape" &&
				Each.Body.Member === "$executeCommand",
		)! as unknown as { readonly Body: Record<string, unknown> };

		const Saved = new Map<string, unknown>();

		for (const Field of ["Owner", "ReplyPolicy"]) {
			Saved.set(Field, Row.Body[Field]);

			if (Field in Row.Body) delete Row.Body[Field];
		}

		RegisterMainContext(
			{
				set() {
					return undefined;
				},
			},

			{
				MainThreadCommandsShape: {
					nid: 7,
					sid: "MainThreadCommandsShape",
				},
			},

			NewLedger(),
		);

		const Frame = RequestFrame(400, 7, "$executeCommand", ["cmd"]);

		try {
			Row.Body["Owner"] = "Mountain";

			Row.Body["ReplyPolicy"] = "NoReply";

			expect(ShouldRelayExtHostFrame(Frame)).toBe(false);

			Row.Body["Owner"] = "StockRenderer";

			Row.Body["ReplyPolicy"] = "AwaitRenderer";

			expect(ShouldRelayExtHostFrame(Frame)).toBe(true);
		} finally {
			for (const [Field, Value] of Saved) {
				if (Value === undefined) delete Row.Body[Field];
				else Row.Body[Field] = Value;
			}
		}
	});

	it("decides stock-owned answers, no-renderer refusals, and Mountain forwarding from the generated route", () => {
		try {
			SetRendererRelayAvailable(false);

			expect(
				ResolveReplyDisposition(
					ResolveReplyRoute(
						"ExtHostRPC/MainThreadStatusBarShape",

						"$setEntry",
					),
				),
			).toBe("Answer");

			expect(
				ResolveReplyDisposition(
					ResolveReplyRoute(
						"ExtHostRPC/MainThreadCommandsShape",

						"$executeCommand",
					),
				),
			).toBe("RefuseNoRenderer");

			expect(
				ResolveReplyDisposition(
					ResolveReplyRoute(
						"ExtHostRPC/ExtHostLanguageFeaturesShape",

						"$provideHover",
					),
				),
			).toBe("ForwardMountain");

			SetRendererRelayAvailable(true);

			expect(
				ResolveReplyDisposition(
					ResolveReplyRoute(
						"ExtHostRPC/MainThreadCommandsShape",

						"$executeCommand",
					),
				),
			).toBe("Answer");

			expect(
				ResolveReplyDisposition(
					ResolveReplyRoute(
						"ExtHostRPC/ExtHostLanguageFeaturesShape",

						"$provideHover",
					),
				),
			).toBe("ForwardMountain");
		} finally {
			SetRendererRelayAvailable(false);
		}
	});

	it("passes the source-resolved ownership route to the Relay hook", async () => {
		const Row = SurfaceDescriptorRows.find(
			(Each) =>
				Each.Body.Shape === "MainThreadCommandsShape" &&
				Each.Body.Member === "$executeCommand",
		)! as unknown as { readonly Body: Record<string, unknown> };

		const Saved = new Map<string, unknown>();

		for (const Field of ["Owner", "ReplyPolicy"]) {
			Saved.set(Field, Row.Body[Field]);

			if (Field in Row.Body) delete Row.Body[Field];
		}

		try {
			Row.Body["Owner"] = "Mountain";

			Row.Body["ReplyPolicy"] = "NoReply";

			SetRendererRelayAvailable(false);

			const Registered = new Map<number, any>();

			const Routes: any[] = [];

			RegisterMainContext(
				{
					set(Identifier: { nid: number }, Handler: any) {
						Registered.set(Identifier.nid, Handler);

						return Handler;
					},
				},

				{
					MainThreadCommandsShape: {
						nid: 9,

						sid: "MainThreadCommandsShape",
					},
				},

				NewLedger(),

				(Surface, Method, Arguments, Route) => {
					Routes.push(Route);

					return Promise.resolve("relayed");
				},
			);

			await expect(
				WithExtHostRequest(
					BeginExtHostRequest(
						700,

						1,

						"$executeCommand",

						9,

						"MainThreadCommandsShape",
					),

					() => Registered.get(9).$executeCommand("cmd"),
				),
			).resolves.toBe("relayed");

			expect(Routes).toHaveLength(1);

			expect(Routes[0]).toMatchObject({
				Body: {
					MountainForward: true,

					Owner: "Mountain",

					RawRelay: false,

					StockReply: "None",
				},
			});
		} finally {
			for (const [Field, Value] of Saved) {
				if (Value === undefined) delete Row.Body[Field];
				else Row.Body[Field] = Value;
			}

			SetRendererRelayAvailable(false);
		}
	});
});
