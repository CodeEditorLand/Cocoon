/**
 * # Cocoon/Test/Handshake.test.ts: handshake state-machine gate.
 *
 * @module Test/Handshake
 *
 * ## Contract
 *
 * - `CreateHandshake transitions wait-ready -> wait-initialized -> rpc`:
 *   `Ready` sends init data once, `Initialized` starts RPC once, and `Phase()`
 *   reflects each transition.
 * - `out-of-order and duplicate messages are ignored`: `Initialized` before
 *   `Ready`, repeated `Ready`, repeated `Initialized` and messages after `rpc`
 *   call no hook.
 * - `MUST` call `SendInitData` and `StartRPC` exactly once across a full run.
 * - `optional timeout fires once for a stalled handshake and stops after rpc`:
 *   `{ TimeoutMs, OnTimeout }` calls `OnTimeout` once at the deadline while
 *   waiting for `Ready`, and a completed handshake (or `Dispose()`) never
 *   calls it.
 *
 * ## Limits
 *
 * - Uses string sentinels for `Ready`/`Initialized`; the `MessageType` decoding
 *   from the Rest output is owned by `Main.ts`.
 */

import { describe, expect, it, vi } from "vitest";

import { CreateHandshake } from "../Source/Protocol/Handshake.js";

function Recorder(): {

	Calls: string[];

	Hooks: {
		IsReady(Message: unknown): boolean;

		IsInitialized(Message: unknown): boolean;

		SendInitData(): void;

		StartRPC(): void;
	};
} {

	const Calls: string[] = [];

	return {
		Calls,

		Hooks: {
			IsInitialized: (Message) => Message === "initialized",

			IsReady: (Message) => Message === "ready",

			SendInitData: () => Calls.push("SendInitData"),

			StartRPC: () => Calls.push("StartRpc"),
		},
	};
}

describe("Handshake boundary", () => {
	it("CreateHandshake transitions wait-ready -> wait-initialized -> rpc", () => {
		const { Calls, Hooks } = Recorder();

		const Handshake = CreateHandshake(Hooks);

		expect(Handshake.Phase()).toBe("wait-ready");

		Handshake.OnMessage("ready");

		expect(Handshake.Phase()).toBe("wait-initialized");

		expect(Calls).toEqual(["SendInitData"]);

		Handshake.OnMessage("initialized");

		expect(Handshake.Phase()).toBe("rpc");

		expect(Calls).toEqual(["SendInitData", "StartRpc"]);
	});

	it("out-of-order and duplicate messages are ignored", () => {
		const { Calls, Hooks } = Recorder();

		const Handshake = CreateHandshake(Hooks);

		Handshake.OnMessage("initialized");

		expect(Handshake.Phase()).toBe("wait-ready");

		expect(Calls).toEqual([]);

		Handshake.OnMessage("other");

		expect(Handshake.Phase()).toBe("wait-ready");

		Handshake.OnMessage("ready");

		Handshake.OnMessage("ready");

		Handshake.OnMessage("other");

		expect(Handshake.Phase()).toBe("wait-initialized");

		expect(Calls).toEqual(["SendInitData"]);

		Handshake.OnMessage("initialized");

		Handshake.OnMessage("initialized");

		Handshake.OnMessage("ready");

		Handshake.OnMessage("other");

		expect(Handshake.Phase()).toBe("rpc");

		expect(Calls).toEqual(["SendInitData", "StartRpc"]);
	});

	it("optional timeout fires once for a stalled handshake and stops after rpc", () => {
		vi.useFakeTimers();

		try {
			const { Hooks } = Recorder();

			let TimedOut = 0;

			const Handshake = CreateHandshake(Hooks, {
				OnTimeout: () => {
					TimedOut += 1;
				},

				TimeoutMs: 100,
			});

			vi.advanceTimersByTime(99);

			expect(TimedOut).toBe(0);

			vi.advanceTimersByTime(1);

			expect(TimedOut).toBe(1);

			Handshake.OnMessage("ready");

			Handshake.OnMessage("initialized");

			vi.advanceTimersByTime(1000);

			expect(TimedOut).toBe(1);
		} finally {
			vi.useRealTimers();
		}
	});

	it("Dispose cancels a pending timeout", () => {
		vi.useFakeTimers();

		try {
			const { Hooks } = Recorder();

			let TimedOut = 0;

			const Handshake = CreateHandshake(Hooks, {
				OnTimeout: () => {
					TimedOut += 1;
				},

				TimeoutMs: 50,
			});

			Handshake.Dispose();

			vi.advanceTimersByTime(1000);

			expect(TimedOut).toBe(0);
		} finally {
			vi.useRealTimers();
		}
	});
});
