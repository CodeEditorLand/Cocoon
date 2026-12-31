/**
 * # Cocoon/Source/Protocol/Validation/CreateFrameQuarantine.ts: bounded synchronous quarantine collector for rejected ext-host frames.
 *
 * @module Protocol/Validation/CreateFrameQuarantine
 *
 * ## Contract
 *
 * - `CreateFrameQuarantine(Option?)` returns a synchronous collector that
 *   validates each admitted frame with `ValidateExtHostFrame`.
 * - `Admit(Bytes)` returns `undefined` for an accepted frame; for a rejected
 *   frame it records a bounded `FrameQuarantineRecord` and returns it. It
 *   never throws.
 * - Retention is bounded by `MaxRecordCount` (default 32) records and
 *   `MaxRetainedBytes` (default 2048 preview bytes); the oldest records are
 *   evicted first and counted in `DroppedCount`.
 * - `Snapshot()` returns copies; `Clear()` resets records and counters.
 */

import type { FrameLimit } from "./FrameLimit.js";

import {
	CreateFrameQuarantineRecord,
	CreateFrameQuarantineSnapshot,
	type FrameQuarantine,
	type FrameQuarantineOption,
	type FrameQuarantineRecord,
	type FrameQuarantineSnapshot,
} from "./FrameQuarantineRecord.js";

import QuarantineExtHostFrame from "./QuarantineExtHostFrame.js";

import ValidateExtHostFrame from "./ValidateExtHostFrame.js";

export interface FrameQuarantineCollectorOption extends FrameQuarantineOption {
	readonly MaxRecordCount?: number;

	readonly MaxRetainedBytes?: number;

	readonly Limit?: Partial<FrameLimit>;
}

const NormalizeCount = (
	Value: number | undefined,

	Fallback: number,
): number =>
	Value === undefined || !Number.isFinite(Value)
		? Fallback
		: Math.max(0, Math.floor(Value));

const RetainedBytesOf = (Record: FrameQuarantineRecord): number =>
	Record.Body.Preview.length === 0
		? 0
		: (Record.Body.Preview.length + 1) / 3;

/** Creates a bounded synchronous quarantine collector. */
export const CreateFrameQuarantine = (
	Option?: FrameQuarantineCollectorOption,
): FrameQuarantine => {
	const MaxRecordCount = NormalizeCount(Option?.MaxRecordCount, 32);

	const MaxRetainedBytes = NormalizeCount(
		Option?.MaxRetainedBytes,

		2048,
	);

	const Records: FrameQuarantineRecord[] = [];

	let RetainedBytes = 0;

	let DroppedCount = 0;

	let SnapshotSequence = 0;

	const Admit = (Bytes: unknown): FrameQuarantineRecord | undefined => {
		try {
			const Result = ValidateExtHostFrame(Bytes, Option?.Limit);

			if (Result.Accept) return undefined;

			const Record = QuarantineExtHostFrame(
				Bytes,

				Result.Diagnostics,

				Option,
			);

			Records.push(Record);

			RetainedBytes += RetainedBytesOf(Record);

			while (
				Records.length > MaxRecordCount ||
				(RetainedBytes > MaxRetainedBytes && Records.length > 0)
			) {
				RetainedBytes -= RetainedBytesOf(Records.shift()!);

				DroppedCount += 1;
			}

			return Record;
		} catch {
			// Last-resort boundary: quarantine admission must never throw into
			// the event loop.
			DroppedCount += 1;

			return undefined;
		}
	};

	const Snapshot = (): FrameQuarantineSnapshot => {
		SnapshotSequence += 1;

		return CreateFrameQuarantineSnapshot(SnapshotSequence, {
			DroppedCount,
			RecordCount: Records.length,
			Records: Records.map((Record) =>
				CreateFrameQuarantineRecord({
					...Record.Body,
					Diagnostics: Record.Body.Diagnostics.map((Diagnostic) => ({
						...Diagnostic,
						Body: { ...Diagnostic.Body },
					})),
				}),
			),
			RetainedBytes,
		});
	};

	const Clear = (): void => {
		Records.length = 0;

		RetainedBytes = 0;

		DroppedCount = 0;
	};

	return { Admit, Clear, Snapshot };
};

export default CreateFrameQuarantine;
