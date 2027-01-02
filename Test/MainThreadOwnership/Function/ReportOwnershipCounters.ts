/**
 * # Cocoon/Test/MainThreadOwnership/Function/ReportOwnershipCounters.ts: test body proving ownership counters report stock short-circuits, no-renderer refusals and Mountain forwards.
 *
 * @module Test/MainThreadOwnership/Function/ReportOwnershipCounters
 */

import { expect, vi } from "vitest";

import MountainRoute from "../Value/MountainRoute.js";

import MockSharedSubmit from "./MockSharedSubmit.js";

/** Assert the ownership snapshot counters count each disposition path exactly once per call. */
export default async (): Promise<void> => {
	MockSharedSubmit();

	vi.resetModules();

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	const { default: ReplyRoutingSnapshot } = await import(
		"../../../Source/Protocol/Reply/Function/ReplyRoutingSnapshot.js"
	);

	const { default: SetRendererRelayAvailable } = await import(
		"../../../Source/Protocol/Reply/Function/SetRendererRelayAvailable.js"
	);

	const Before = (ReplyRoutingSnapshot() as any).Ownership;

	const PreviousAvailable = (ReplyRoutingSnapshot() as any)
		.RendererRelayAvailable;

	try {
		SetRendererRelayAvailable(true);

		const Hook = CreateRelay({
			Timeout: 1000,
			Token: "session-secret",
		});

		await Hook(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$setEntry",

			[1],
		);

		await Hook(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$disposeEntry",

			[1],
		);

		SetRendererRelayAvailable(false);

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

		await Hook(
			"ExtHostRPC/ExtHostLanguageFeaturesShape",

			"$provideHover",

			[1],

			MountainRoute,
		);

		const After = (ReplyRoutingSnapshot() as any).Ownership;

		expect(
			After.StockShortCircuitedCalls -
				Before.StockShortCircuitedCalls,
		).toBe(2);

		expect(
			After.NoRendererRefusals - Before.NoRendererRefusals,
		).toBe(1);

		expect(
			After.MountainForwardedCalls - Before.MountainForwardedCalls,
		).toBe(1);
	} finally {
		SetRendererRelayAvailable(PreviousAvailable);
	}
};
