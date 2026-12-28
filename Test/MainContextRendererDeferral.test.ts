/**
 * # Cocoon/Test/MainContextRendererDeferral.test.ts: renderer-owned main-thread shapes are not answered by Cocoon.
 *
 * Verifies that a surface listed in the deferral set is registered as a pending
 * actor (never settling, never calling the Mountain relay), that the default
 * registration still relays it, and that other surfaces keep relaying.
 */

import { describe, expect, it } from "vitest";

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";

import {
	BeginExtHostRequest,
	ResetReplyRouting,
	RouteRendererFrame,
	SetRendererRelayAvailable,
	WithExtHostRequest,
} from "../Source/Protocol/Reply.js";

const DebugSurface = "ExtHostRPC/MainThreadDebugServiceShape";

const MainContext = {

	MainThreadDebugServiceShape: { nid: 7, sid: "MainThreadDebugServiceShape" },

	MainThreadStatusBarShape: {
		nid: 9,

		sid: "MainThreadStatusBarShape",
	},

	MainThreadWindowShape: { nid: 8, sid: "MainThreadWindowShape" },
};

const ReplyOKJSONFrame = (RequestID: number, Value: unknown): Uint8Array => {

	const Text = Buffer.from(JSON.stringify(Value), "utf8");

	const Header = Buffer.alloc(9);

	Header[0] = 9;

	Header.writeUInt32BE(RequestID, 1);

	Header.writeUInt32BE(Text.length, 5);

	return Uint8Array.from(Buffer.concat([Header, Text]));
};

describe("MainContext renderer deferral", () => {
	it("defers the debug service shape through the shared pending wait and resolves from the renderer reply", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 500 });

		SetRendererRelayAvailable(true);

		const Locals: Record<number, any> = {};

		const RPC = {
			set(Identifier: { nid: number }, Value: any) {
				Locals[Identifier.nid] = Value;

				return Value;
			},
		};

		let Relayed = 0;

		const Ledger = RegisterMainContext(
			RPC,

			MainContext,

			NewLedger(),

			() => {
				Relayed += 1;

				return undefined;
			},

			undefined,

			undefined,
		);

		const Debug = Locals[7];

		const Context = BeginExtHostRequest(
			42,

			1,

			"$startDebugging",

			7,

			"MainThreadDebugServiceShape",
		);

		const Pending = WithExtHostRequest(Context, () =>
			Debug.$startDebugging(undefined, { type: "node" }, {}),
		);

		expect(Relayed).toBe(0);

		expect(Ledger.Deferred).toBe(1);

		expect(Ledger.Relay).toBe(0);

		const Decision = RouteRendererFrame(ReplyOKJSONFrame(42, true));

		expect(Decision.Forward).toBe(true);

		expect(Decision.Consumed).toBe("Pending");

		Decision.Complete?.();

		await expect(Pending).resolves.toBe(true);

		const Second = WithExtHostRequest(
			BeginExtHostRequest(
				43,

				1,

				"$stopDebugging",

				7,

				"MainThreadDebugServiceShape",
			),

			() => Debug.$stopDebugging("session"),
		);

		const SecondDecision = RouteRendererFrame(ReplyOKJSONFrame(43, null));

		SecondDecision.Complete?.();

		await expect(Second).resolves.toBeNull();

		expect(Relayed).toBe(0);

		expect(Ledger.Relay).toBe(0);

		// Generated void rows (StockReply None) keep relaying through the hook.
		const StatusBar = Locals[9];

		await StatusBar.$setEntry({ id: "test" }, "test", 0);

		expect(Relayed).toBe(1);

		expect(Ledger.Relay).toBe(1);

		SetRendererRelayAvailable(false);
	});

	it("rejects an explicitly deferred call without an RPC request context instead of hanging", async () => {
		ResetReplyRouting({ Clock: CreateManualClock(), TimeoutMs: 500 });

		SetRendererRelayAvailable(true);

		const Locals: Record<number, any> = {};

		const RPC = {
			set(Identifier: { nid: number }, Value: any) {
				Locals[Identifier.nid] = Value;

				return Value;
			},
		};

		RegisterMainContext(
			RPC,

			{
				MainThreadDebugServiceShape:
					MainContext.MainThreadDebugServiceShape,
			},

			NewLedger(),

			undefined,

			undefined,
		);

		await expect(
			Locals[7].$startDebugging(undefined, { type: "node" }, {}),
		).rejects.toMatchObject({
			code: "common.transport.unavailable",
		});

		SetRendererRelayAvailable(false);
	});

	it("relays the debug service shape by default", async () => {
		SetRendererRelayAvailable(false);

		const Locals: Record<number, any> = {};

		const RPC = {
			set(Identifier: { nid: number }, Value: any) {
				Locals[Identifier.nid] = Value;

				return Value;
			},
		};

		let Relayed = 0;

		const Ledger = RegisterMainContext(
			RPC,

			{
				MainThreadDebugServiceShape:
					MainContext.MainThreadDebugServiceShape,
			},

			NewLedger(),

			() => {
				Relayed += 1;

				return Promise.resolve(true);
			},
		);

		expect(
			await Locals[7].$startDebugging(undefined, { type: "node" }, {}),
		).toBe(true);

		expect(Relayed).toBe(1);

		expect(Ledger.Relay).toBe(1);
	});
});
