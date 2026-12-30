/**
 * # Cocoon/Test/ExtensionHostRelay.test.ts: renderer-to-ext-host frame queue gate.
 *
 * @module Test/ExtensionHostRelay
 *
 * ## Contract
 *
 * - `SendToExtHost` queues renderer RPC frames while no ext-host sink is
 *   attached and while the sink is attached but its RPC handshake is not
 *   ready, returning `true` for accepted frames.
 * - `MarkExtHostReady` flushes the queued frames to the sink in arrival order;
 *   later frames are written immediately.
 * - `DetachExtHost` clears readiness and the queue for that session; frames
 *   sent afterwards queue for the next session.
 * - The pending queue is bounded: once 8192 frames are queued further frames
 *   are refused with `false`.
 */

import { beforeEach, describe, expect, it } from "vitest";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import MarkExtHostReady from "../Source/Protocol/Server/Function/ExtHost/MarkExtHostReady.js";

import SendToExtHost from "../Source/Protocol/Server/Function/ExtHost/SendToExtHost.js";

import State from "../Source/Protocol/Server/Value/State.js";

function CreateSink(): {

	Frames: Uint8Array[];

	Sink: {
		OnData: (Next: (Bytes: Uint8Array) => void) => void;

		Send: (Bytes: Uint8Array) => void;
	};
} {

	const Frames: Uint8Array[] = [];

	return {
		Frames,

		Sink: {
			OnData: () => {},

			Send: (Bytes) => Frames.push(Uint8Array.from(Bytes)),
		},
	};
}

beforeEach(() => {
	DetachExtHost();

	State.ExtHost = undefined;

	State.ExtHostReady = false;

	State.PendingExtHostFrames = [];

	State.PendingExtHostBytes = 0;
});

describe("renderer-to-ext-host frame gate", () => {
	it("queues frames before attach and before ready, then flushes in order", () => {
		const First = CreateSink();

		expect(SendToExtHost(new Uint8Array([1, 2]))).toBe(true);

		AttachExtHost(First.Sink);

		expect(First.Frames).toEqual([]);

		// Attached, but the ext-host handshake has not reached RPC phase yet.
		expect(SendToExtHost(new Uint8Array([3, 4]))).toBe(true);

		expect(First.Frames).toEqual([]);

		MarkExtHostReady();

		expect(First.Frames).toEqual([
			new Uint8Array([1, 2]),

			new Uint8Array([3, 4]),
		]);

		expect(SendToExtHost(new Uint8Array([5, 6]))).toBe(true);

		expect(First.Frames).toEqual([
			new Uint8Array([1, 2]),

			new Uint8Array([3, 4]),

			new Uint8Array([5, 6]),
		]);
	});

	it("detach resets readiness and drops pending frames for the old session", () => {
		const First = CreateSink();

		AttachExtHost(First.Sink);

		expect(SendToExtHost(new Uint8Array([7]))).toBe(true);

		DetachExtHost(First.Sink);

		expect(State.PendingExtHostFrames).toEqual([]);

		expect(SendToExtHost(new Uint8Array([8]))).toBe(true);

		const Second = CreateSink();

		AttachExtHost(Second.Sink);

		MarkExtHostReady();

		expect(First.Frames).toEqual([]);

		expect(Second.Frames).toEqual([new Uint8Array([8])]);
	});

	it("bounds the pending queue while the ext host is unavailable", () => {
		for (let Index = 0; Index < 8192; Index++) {
			expect(SendToExtHost(new Uint8Array([Index & 0xff]))).toBe(true);
		}

		expect(SendToExtHost(new Uint8Array([1]))).toBe(false);

		DetachExtHost();

		expect(State.PendingExtHostFrames).toEqual([]);

		expect(State.PendingExtHostBytes).toBe(0);
	});
});
