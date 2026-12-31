/**
 * # Cocoon/Source/Protocol/Validation/QuarantineExtHostFrame.ts: pure quarantine snapshot for a rejected ext-host frame.
 *
 * @module Protocol/Validation/QuarantineExtHostFrame
 *
 * ## Contract
 *
 * - `QuarantineExtHostFrame(Bytes, Diagnostics, Option?)` returns a
 *   `FrameQuarantineRecord` with a bounded hex preview (`PreviewBytes`,
 *   default 32), a deterministic FNV-1a 32-bit fingerprint over at most the
 *   first `FingerprintBytes` bytes (default 4096) through the shared Common
 *   `Digest` owner (`DigestFNV1a32`), the original byte length, and a copy of
 *   the diagnostics. It never throws.
 * - `FingerprintFrameBytes(Bytes, Limit?)` exposes the same non-cryptographic
 *   fingerprint for tests and diagnostics.
 */

import { DigestFNV1a32 } from "@codeeditorland/common/Target/Function/Digest.js";

import type { FrameDiagnostic } from "./FrameDiagnostic.js";

import {
	CreateFrameQuarantineRecord,
	type FrameQuarantineOption,
	type FrameQuarantineRecord,
} from "./FrameQuarantineRecord.js";

const NormalizeByteCount = (
	Value: number | undefined,

	Fallback: number,
): number =>
	Value === undefined || !Number.isFinite(Value)
		? Fallback
		: Math.max(0, Math.floor(Value));

/** Non-cryptographic FNV-1a 32-bit fingerprint over a bounded prefix. */
export const FingerprintFrameBytes = (
	Bytes: Uint8Array,

	Limit: number = 4096,
): string => DigestFNV1a32(Bytes, NormalizeByteCount(Limit, 4096));

/** Builds a bounded quarantine record for one rejected frame. */
export const QuarantineExtHostFrame = (
	Bytes: unknown,

	Diagnostics: readonly FrameDiagnostic[],

	Option?: FrameQuarantineOption,
): FrameQuarantineRecord => {
	const Source = Bytes instanceof Uint8Array ? Bytes : new Uint8Array(0);

	const PreviewBytes = NormalizeByteCount(Option?.PreviewBytes, 32);

	const FingerprintBytes = NormalizeByteCount(
		Option?.FingerprintBytes,

		4096,
	);

	const PreviewEnd = Math.min(Source.length, PreviewBytes);

	let Preview = "";

	for (let Index = 0; Index < PreviewEnd; Index += 1) {
		Preview +=
			(Index === 0 ? "" : " ") +
			Source[Index]!.toString(16).padStart(2, "0");
	}

	return CreateFrameQuarantineRecord({
		ByteLength: Source.length,

		Diagnostics: Diagnostics.map((Diagnostic) => ({
			...Diagnostic,

			Body: { ...Diagnostic.Body },
		})),

		Disposition: "Quarantine",

		Fingerprint: FingerprintFrameBytes(Source, FingerprintBytes),

		Preview,
	});
};

export default QuarantineExtHostFrame;
