/**
 * # Cocoon/Test/Latency/Function/Measure.ts: test body proving `Measure` reports monotonic uptime from the injected clock.
 *
 * @module Test/Latency/Function/Measure
 */

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { expect } from "vitest";

import Measure from "../../../Source/Protocol/Latency/Function/Measure.js";

/** Jump wall time and advance monotonic uptime inside a measured body. */
export default async (): Promise<void> => {
	const Clock = CreateManualClock(0, 0);

	const { Ms, Result } = await Measure(() => {
		Clock.SetWallMillis(1_000_000);

		Clock.Advance(25);

		return "done";
	}, Clock);

	expect(Result).toBe("done");

	expect(Ms).toBe(25);
};
