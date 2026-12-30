/**
 * # Cocoon/Source/Protocol/Latency/Function/Measure.ts: measures elapsed milliseconds of an async body.
 *
 * @module Protocol/Latency/Function/Measure
 */

import {
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

/** Awaits `Fn` and reports its result plus elapsed milliseconds. */
export default async <T>(
	Fn: () => T | Promise<T>,

	Clock: Clock = SystemClock,
): Promise<{ Result: T; Ms: number }> => {

	const Start = Clock.Uptime();

	const Result = await Fn();

	return { Ms: Clock.Uptime() - Start, Result };
};
