/**
 * # Cocoon/Test/MainThreadOwnership/Function/QuarantineMalformedFrames.ts: test body proving malformed frames are quarantined before the ownership filter and handshake bytes are dropped.
 *
 * @module Test/MainThreadOwnership/Function/QuarantineMalformedFrames
 */

import { expect, vi } from "vitest";

import FlushReplyQueue from "./FlushReplyQueue.js";

import MockRelayNotification from "./MockRelayNotification.js";

/** Assert malformed frames log one quarantine error and never reach the notification relay. */
export default async (): Promise<void> => {
	const Relay = MockRelayNotification();

	vi.resetModules();

	const { default: QueueExtHostReply } = await import(
		"../../../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js"
	);

	const { default: ShouldRelayExtHostFrame } = await import(
		"../../../Source/Protocol/Ownership/ExtHostFrameOwnership.js"
	);

	const { default: State } = await import(
		"../../../Source/Protocol/Server/Value/State.js"
	);

	const Log = vi.spyOn(console, "error").mockImplementation(() => {});

	expect(ShouldRelayExtHostFrame(new Uint8Array([7, 1]))).toBe(true);

	expect(ShouldRelayExtHostFrame(new Uint8Array([3, 0, 0]))).toBe(true);

	expect(ShouldRelayExtHostFrame(new Uint8Array([1, 0]))).toBe(true);

	QueueExtHostReply(new Uint8Array([2]));

	QueueExtHostReply(new Uint8Array([1]));

	QueueExtHostReply(new Uint8Array([3, 0, 0]));

	QueueExtHostReply(new Uint8Array([1, 0]));

	await FlushReplyQueue(State.ReplyQueue);

	expect(Relay).not.toHaveBeenCalled();

	expect(Log).toHaveBeenCalledWith(
		"[cocoon] quarantined malformed ext-host frame:",

		expect.any(String),
	);

	Log.mockRestore();
};
