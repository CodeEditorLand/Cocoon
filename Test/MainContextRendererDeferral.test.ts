/**
 * # Cocoon/Test/MainContextRendererDeferral.test.ts: renderer-owned main-thread shapes are not answered by Cocoon.
 *
 * Verifies that a surface listed in the deferral set is registered as a pending
 * actor (never settling, never calling the Mountain relay), that the default
 * registration still relays it, and that other surfaces keep relaying.
 */

import { describe, expect, it } from "vitest";

import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";

const DebugSurface = "ExtHostRPC/MainThreadDebugServiceShape";

const MainContext = {
	MainThreadDebugServiceShape: { nid: 7, sid: "MainThreadDebugServiceShape" },

	MainThreadWindowShape: { nid: 8, sid: "MainThreadWindowShape" },
};

const PendingWithin = async (
	PromiseValue: Promise<unknown>,

	Milliseconds = 25,
): Promise<boolean> => {
	return Promise.race([
		PromiseValue.then(() => false),

		new Promise<boolean>((Resolve) =>
			setTimeout(() => Resolve(true), Milliseconds),
		),
	]);
};

describe("MainContext renderer deferral", () => {
	it("defers the debug service shape to the renderer without calling the relay", async () => {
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

			new Set([DebugSurface]),
		);

		const Debug = Locals[7];

		expect(
			await PendingWithin(Debug.$registerDebugTypes(["pwa-node"])),
		).toBe(true);

		expect(await PendingWithin(Debug.$acceptDAMessage(1, {}))).toBe(true);

		expect(await PendingWithin(Debug.$provideDebugAdapter(1, {}))).toBe(
			true,
		);

		expect(Relayed).toBe(0);

		expect(Ledger.Relay).toBe(0);

		// Non-deferred shapes keep relaying through the hook.
		const Window = Locals[8];

		await Window.$openUri();

		expect(Relayed).toBe(1);

		expect(Ledger.Relay).toBe(1);
	});

	it("relays the debug service shape by default", async () => {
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
