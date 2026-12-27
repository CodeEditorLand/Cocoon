/**
 * # Cocoon/Test/TestingRoutes.test.ts: upstream-shaped testing route behavior.
 *
 * @module Test/TestingRoutes
 *
 * ## Contract
 *
 * - `RunControllerTestsOf` passes a numeric `profileId` to the vanilla
 *   `ExtHostTesting.$runControllerTests` request so the extension host's
 *   `Map<number, TestRunProfile>` lookup resolves.
 * - The legacy `ExtHostTesting$runControllerTests` envelope keeps
 *   `controllerId`, `runId`, `testIds` and `excludeExtIds`.
 * - `InterceptMainThreadCall` records `$updateController` patches for
 *   `test.poll` without swallowing the forwarded call.
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Uses fake proxies and state; no live extension host.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import InterceptMainThreadCall from "../Source/Protocol/Relay/Function/Queue/InterceptMainThreadCall.js";

import State from "../Source/Protocol/Relay/Value/State.js";

import RunControllerTestsOf from "../Source/Protocol/Reverse/Testing/Function/RunControllerTestsOf.js";

const BuildState = (Proxy: any) =>
	({
		ExtHostContext: { ExtHostTesting: 1 },

		RPC: { getProxy: () => Proxy },
	}) as any;

describe("Cocoon testing routes", () => {
	beforeEach(() => {
		State.TestEvents.length = 0;
	});

	it("forwards legacy provider runs with numeric profileId and normalized ids", async () => {
		let Captured: any[] = [];

		const Proxy = {
			$runControllerTests: vi.fn(async (Requests: any[]) => {
				Captured = Requests;

				return [];
			}),
		};

		await RunControllerTestsOf(
			BuildState(Proxy),

			{
				ControllerIdentifier: "rust",
				ProfileIdentifier: "7",
				RunIdentifier: "test-run-1",
				TestRunRequest: {
					exclude: ["rust\u0000skip"],
					include: ["rust\u0000suite"],
					profileId: "7",
				},
			},

			"ExtHostTesting$runControllerTests",
		);

		expect(Proxy.$runControllerTests).toHaveBeenCalledTimes(1);

		expect(Captured).toEqual([
			{
				controllerId: "rust",
				excludeExtIds: ["rust\u0000skip"],
				profileId: 7,
				runId: "test-run-1",
				testIds: ["rust\u0000suite"],
			},
		]);
	});

	it("records $updateController for test.poll and still forwards it", () => {
		const Result = InterceptMainThreadCall(
			"MainThreadTesting",

			"$updateController",

			["rust", { capabilities: 4, label: "Rust Tests" }],
		);

		expect(Result).toBeUndefined();

		expect(State.TestEvents.at(-1)).toEqual({
			controllerID: "rust",

			kind: "controller-updated",

			patch: { capabilities: 4, label: "Rust Tests" },
		});
	});
});
