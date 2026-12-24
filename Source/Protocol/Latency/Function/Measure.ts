/**
 * # Cocoon/Source/Protocol/Latency/Function/Measure.ts: measures elapsed milliseconds of an async body.
 *
 * @module Protocol/Latency/Function/Measure
 */

/** Awaits `Fn` and reports its result plus elapsed milliseconds. */
export default (async <T>(
	Fn: () => T | Promise<T>,
): Promise<{ Result: T; Ms: number }> => {
	const Start = performance.now();

	const Result = await Fn();

	return { Ms: performance.now() - Start, Result };
});
