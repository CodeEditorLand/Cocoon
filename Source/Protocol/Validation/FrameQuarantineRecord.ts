/**
 * # Cocoon/Source/Protocol/Validation/FrameQuarantineRecord.ts: bounded description of a rejected ext-host frame.
 *
 * @module Protocol/Validation/FrameQuarantineRecord
 *
 * ## Contract
 *
 * - `FrameQuarantineRecord` keeps only a bounded hex preview, a deterministic
 *   fingerprint, the original byte length, and the structured diagnostics; it
 *   never retains the full rejected payload.
 * - `FrameQuarantineOption` bounds preview and fingerprint work.
 * - `FrameQuarantineSnapshot` is a point-in-time copy of a collector.
 */

import type { FrameDiagnostic } from "./FrameDiagnostic.js";

export interface FrameQuarantineRecord {

	readonly Disposition: "Quarantine";

	readonly ByteLength: number;

	readonly Fingerprint: string;

	readonly Preview: string;

	readonly Diagnostics: readonly FrameDiagnostic[];
}

export interface FrameQuarantineOption {

	readonly PreviewBytes?: number;

	readonly FingerprintBytes?: number;
}

export interface FrameQuarantineSnapshot {

	readonly RecordCount: number;

	readonly RetainedBytes: number;

	readonly DroppedCount: number;

	readonly Records: readonly FrameQuarantineRecord[];
}

export interface FrameQuarantine {

	Admit(Bytes: unknown): FrameQuarantineRecord | undefined;

	Snapshot(): FrameQuarantineSnapshot;

	Clear(): void;
}
