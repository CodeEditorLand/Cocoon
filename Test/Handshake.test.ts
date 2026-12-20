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
 * - `MUST` call `SendInitData` and `StartRpc` exactly once across a full run.
 *
 * ## Limits
 *
 * - Uses string sentinels for `Ready`/`Initialized`; the `MessageType` decoding
 *   from the Rest output is owned by `Main.ts`.
 */

import { describe, expect, it } from "vitest";

import { CreateHandshake } from "../Source/Protocol/Handshake.js";

function Recorder(): {

	Calls: string[];

	Hooks: {
		IsReady(Message: unknown): boolean;

		IsInitialized(Message: unknown): boolean;

		SendInitData(): void;

		StartRpc(): void;
	};
} {

	const Calls: string[] = [];

	return {
		Calls,

		Hooks: {
			IsInitialized: (Message) => Message === "initialized",

			IsReady: (Message) => Message === "ready",

			SendInitData: () => Calls.push("SendInitData"),

			StartRpc: () => Calls.push("StartRpc"),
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
});
