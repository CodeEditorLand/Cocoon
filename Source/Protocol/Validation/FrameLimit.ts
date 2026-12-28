/**
 * # Cocoon/Source/Protocol/Validation/FrameLimit.ts: bounds applied by the ext-host frame validator.
 *
 * @module Protocol/Validation/FrameLimit
 *
 * ## Contract
 *
 * - `DefaultFrameLimit` bounds one frame, its method, JSON text, binary
 *   buffers, JSON nesting depth, mixed-argument count, and buffer count.
 * - `ResolveFrameLimit(Partial)` overlays caller bounds onto the defaults and
 *   normalizes counts to non-negative integers.
 * - `ForbiddenJSONKeys` lists object keys rejected anywhere in parsed JSON to
 *   stop prototype-pollution payloads before dispatch; pass `[]` to disable.
 */

export interface FrameLimit {

	readonly MaxFrameBytes: number;

	readonly MaxMethodBytes: number;

	readonly MaxArgumentBytes: number;

	readonly MaxBufferBytes: number;

	readonly MaxJSONDepth: number;

	readonly MaxMixedArgumentCount: number;

	readonly MaxBufferCount: number;

	readonly ForbiddenJSONKeys: readonly string[];
}

export const DefaultFrameLimit: FrameLimit = {

	ForbiddenJSONKeys: ["__proto__", "constructor", "prototype"],

	MaxArgumentBytes: 8 * 1024 * 1024,

	MaxBufferBytes: 8 * 1024 * 1024,

	MaxBufferCount: 256,

	MaxFrameBytes: 16 * 1024 * 1024,

	MaxJSONDepth: 64,

	MaxMethodBytes: 4096,

	MaxMixedArgumentCount: 255,
};

const NormalizeCount = (
	Value: number | undefined,

	Fallback: number,
): number =>
	Value === undefined || !Number.isFinite(Value)

		? Fallback
		: Math.max(0, Math.floor(Value));

/** Overlays caller bounds onto `DefaultFrameLimit`. */
export const ResolveFrameLimit = (Limit?: Partial<FrameLimit>): FrameLimit => ({
	ForbiddenJSONKeys: [
		...(Limit?.ForbiddenJSONKeys ?? DefaultFrameLimit.ForbiddenJSONKeys),
	],
	MaxArgumentBytes: NormalizeCount(
		Limit?.MaxArgumentBytes,

		DefaultFrameLimit.MaxArgumentBytes,
	),
	MaxBufferBytes: NormalizeCount(
		Limit?.MaxBufferBytes,

		DefaultFrameLimit.MaxBufferBytes,
	),
	MaxBufferCount: NormalizeCount(
		Limit?.MaxBufferCount,

		DefaultFrameLimit.MaxBufferCount,
	),
	MaxFrameBytes: NormalizeCount(
		Limit?.MaxFrameBytes,

		DefaultFrameLimit.MaxFrameBytes,
	),
	MaxJSONDepth: NormalizeCount(
		Limit?.MaxJSONDepth,

		DefaultFrameLimit.MaxJSONDepth,
	),
	MaxMethodBytes: NormalizeCount(
		Limit?.MaxMethodBytes,

		DefaultFrameLimit.MaxMethodBytes,
	),
	MaxMixedArgumentCount: NormalizeCount(
		Limit?.MaxMixedArgumentCount,

		DefaultFrameLimit.MaxMixedArgumentCount,
	),
});
