/**
 * # Cocoon/Test/Latency/Function/MainContextDispatch.ts: test body proving in-process MainContext dispatch stays within `DispatchMs`.
 *
 * @module Test/Latency/Function/MainContextDispatch
 */

import { expect } from "vitest";

import Measure from "../../../Source/Protocol/Latency/Function/Measure.js";

import LatencyBudgets from "../../../Source/Protocol/Latency/Value/LatencyBudgets.js";

import NewLedger from "../../../Source/Protocol/MainContext/Function/NewLedger.js";

import RegisterMainContext from "../../../Source/Protocol/MainContext/Function/RegisterMainContext.js";

/** Register `MainThreadCommandsShape`, warm up and measure 200 `$getCommands` calls. */
export default async (): Promise<void> => {
	const Registered = new Map<string, any>();

	RegisterMainContext(
		{
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		},

		{ MainThreadCommandsShape: "MainThreadCommandsShape" },

		NewLedger(),
	);

	const Handler = Registered.get("MainThreadCommandsShape");

	for (let Warmup = 0; Warmup < 20; Warmup++) {
		await Handler.$getCommands();
	}

	const Samples: number[] = [];

	for (let Index = 0; Index < 200; Index++) {
		const { Ms } = await Measure(() => Handler.$getCommands());

		Samples.push(Ms);
	}

	Samples.sort((Left, Right) => Left - Right);

	expect(Samples[Math.floor(Samples.length * 0.95)]!).toBeLessThan(
		LatencyBudgets.DispatchMs,
	);
};
