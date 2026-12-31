/**
 * # Cocoon/Source/Protocol/Validation/FrameQuarantineRecord.ts: bounded description of a rejected ext-host frame.
 *
 * @module Protocol/Validation/FrameQuarantineRecord
 *
 * ## Contract
 *
 * - `FrameQuarantineRecord` is the canonical `Container<FrameQuarantineRecordKind>`
 *   row keeping only a bounded hex preview, a deterministic fingerprint, the
 *   original byte length, and the structured diagnostics; it never retains the
 *   full rejected payload. Typed fields live in `.Body`.
 * - `FrameQuarantineOption` bounds preview and fingerprint work.
 * - `FrameQuarantineSnapshot` is a point-in-time `Container<FrameQuarantineSnapshotKind>`
 *   copy of a collector; `Records` holds the retained record Containers.
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import type { FrameDiagnostic } from "./FrameDiagnostic.js";

/** Typed body of one bounded rejected-frame quarantine record Container row. */
export interface FrameQuarantineRecordBody {
	readonly Disposition: "Quarantine";

	readonly ByteLength: number;

	readonly Fingerprint: string;

	readonly Preview: string;

	readonly Diagnostics: readonly FrameDiagnostic[];
}

/** Kind schema of one quarantine record Container row. */
export interface FrameQuarantineRecordKind extends Kind {
	readonly Body: FrameQuarantineRecordBody;

	readonly Name: "FrameQuarantineRecord";

	readonly Facets: NoFacets;
}

/** Bounded quarantine record Container row for one rejected frame. */
export type FrameQuarantineRecord = Container<FrameQuarantineRecordKind>;

export interface FrameQuarantineOption {
	readonly PreviewBytes?: number;

	readonly FingerprintBytes?: number;
}

/** Typed body of one point-in-time quarantine collector snapshot Container row. */
export interface FrameQuarantineSnapshotBody {
	readonly RecordCount: number;

	readonly RetainedBytes: number;

	readonly DroppedCount: number;

	readonly Records: readonly FrameQuarantineRecord[];
}

/** Kind schema of one quarantine snapshot Container row. */
export interface FrameQuarantineSnapshotKind extends Kind {
	readonly Body: FrameQuarantineSnapshotBody;

	readonly Name: "FrameQuarantineSnapshot";

	readonly Facets: NoFacets;
}

/** Point-in-time quarantine collector snapshot Container row. */
export type FrameQuarantineSnapshot = Container<FrameQuarantineSnapshotKind>;

export interface FrameQuarantine {
	Admit(Bytes: unknown): FrameQuarantineRecord | undefined;

	Snapshot(): FrameQuarantineSnapshot;

	Clear(): void;
}

/** Build one deterministic quarantine record Container row. */
export const CreateFrameQuarantineRecord = (
	Body: FrameQuarantineRecordBody,
): FrameQuarantineRecord =>
	CreateContainer<FrameQuarantineRecordKind>(
		`FrameQuarantineRecord:${Body.Fingerprint}`,

		Body,
	);

/** Build one quarantine snapshot Container row. */
export const CreateFrameQuarantineSnapshot = (
	Sequence: number,

	Body: FrameQuarantineSnapshotBody,
): FrameQuarantineSnapshot =>
	CreateContainer<FrameQuarantineSnapshotKind>(
		`FrameQuarantineSnapshot:${Sequence}`,

		Body,
	);
