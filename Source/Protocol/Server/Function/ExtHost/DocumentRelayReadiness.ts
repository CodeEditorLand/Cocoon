/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.ts: tracks which documents the ext host has.
 *
 * @module Protocol/Server/Function/ExtHost/DocumentRelayReadiness
 *
 * ## Contract
 *
 * - `KeyOfRelayedDocument(Value) -> string | undefined`: canonical key for a
 *   URI string, URI components (`{scheme, authority, path, query, fragment}`)
 *   or tagged URI (`{external}` / `{href}`). Windows drive letters are
 *   lowercased and percent-encoding is decoded so renderer model URIs and
 *   Mountain's tagged `external` URIs map to the same key.
 * - `InspectRelayedDocumentFrame(Bytes)`: reads only the frame header first and
 *   validates/parses the frame only when its method is
 *   `$acceptDocumentsAndEditorsDelta`, returning the added/removed document
 *   keys.
 * - `NoteQueuedRelayedFrame(Bytes, Delta?)`: observes a renderer frame before
 *   it is written or queued; `removedDocuments` move keys to the Removed
 *   state, `addedDocuments` clear a previous Removed state (the add is in
 *   flight). The optional `Delta` is the result of one
 *   `InspectRelayedDocumentFrame` call shared with the delivery confirmation.
 * - `ConfirmDeliveredRelayedFrame(Bytes, Delta?)`: called after a frame has
 *   been written to the ext-host socket; `addedDocuments` become Delivered and
 *   wake waiting provider requests, `removedDocuments` become Removed. The
 *   optional `Delta` avoids parsing the same delta frame a second time.
 * - `MarkRelayedDocumentAdded(Value)` / `MarkRelayedDocumentRemoved(Value)`:
 *   same transitions for documents added/removed through Cocoon's own reverse
 *   routes (`$acceptModelAdded` / `$acceptModelRemoved`) rather than the
 *   renderer frame relay.
 * - `WaitForRelayedDocument(Key, BudgetMilliseconds?, Clock?) -> Promise<DocumentReadiness>`:
 *   resolves `"Delivered"` when the document is in the ext host, `"Removed"`
 *   when the renderer removed it and did not re-add it within a short grace,
 *   or `"Unknown"` after the bounded wait when no add was ever observed.
 * - `ResetDocumentRelayReadiness()`: clears state for a new ext-host session.
 *
 * ## Why
 *
 * Renderer `$acceptDocumentsAndEditorsDelta` frames travel Wind -> Mountain
 * `cocoon:extensionHostMessage` -> `SendToExtHost` -> ext-host socket, while
 * provider requests travel Mountain's `language:provide*` forward ->
 * `ProcessMountainRequest` -> `LanguageFeatureRequests`. When the provider
 * request reaches Cocoon first, the ext host adapter calls
 * `ExtHostDocuments.getDocument` before the delta is written and logs
 * `provider FAILED` / `Unable to retrieve document from URI`. Both the delta
 * and Cocoon's own RPC requests are written to the same ext-host socket, so a
 * provider route that waits until the delta frame has been written (and only
 * then writes its request) guarantees the ext host processes the document
 * before the provider request, without any synthetic document.
 *
 * Preview editors dispose their model when replaced, so the renderer also
 * sends `removedDocuments` for a document that a still-in-flight provider
 * request refers to. That document will not come back unless the user reopens
 * it; invoking the ext-host provider for it can only log another
 * `Unable to retrieve document` failure. Provider routes therefore skip the
 * provider call (`undefined`/`null` result) when readiness is `"Removed"` or
 * `"Unknown"`, and wait only while a delta is plausibly still in flight.
 *
 * ## Limits
 *
 * - Tracks `$acceptDocumentsAndEditorsDelta` frames relayed through
 *   `SendToExtHost`/`MarkExtHostReady` plus the `$acceptModelAdded` /
 *   `$acceptModelRemoved` reverse routes; other direct delta callers only
 *   update editors (no document state).
 * - Frames with mixed arguments (RPC types 3/4) are not parsed; document
 *   deltas are always JSON-argument frames (types 1/2).
 * - The bounded wait timer comes from the injected `Clock` (default
 *   `SystemClock`) through `ScheduleTimeout`; a test injects `CreateManualClock`.
 */

import {
	ScheduleTimeout,
	SystemClock,
	type Clock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";
import NormalizeURIKey from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

import ReadExtHostFrameHeader from "../../../Reply/Function/ReadExtHostFrameHeader.js";
import ValidateExtHostFrame from "../../../Validation/ValidateExtHostFrame.js";

/** Time a Removed document is given to be re-added before provider calls skip. */
const RemovedGraceMilliseconds = 60;

export type DocumentReadiness = "Delivered" | "Removed" | "Unknown";

const Delivered = new Set<string>();

const Removed = new Set<string>();

const Waiters = new Map<string, Set<(Status: DocumentReadiness) => void>>();

/** Canonical key for a URI string, URI components or tagged URI (shared codec). */
export const KeyOfRelayedDocument = (Value: any): string | undefined =>
	NormalizeURIKey(Value);

export type RelayedDocumentDelta = { Added: string[]; Removed: string[] };

/** Inspects one renderer frame for document add/remove readiness transitions. */
export const InspectRelayedDocumentFrame = (
	Bytes: Uint8Array,
): RelayedDocumentDelta | undefined => {
	// Every renderer frame passes here twice (queued and delivered). Read only
	// the header first: only the document/editor delta frame needs the full
	// frame validation and JSON argument parse.
	const Header = ReadExtHostFrameHeader(Bytes);

	if (!Header || Header.Body.Method !== "$acceptDocumentsAndEditorsDelta") {
		return undefined;
	}

	const Result = ValidateExtHostFrame(Bytes);

	if (!Result.Accept || Result.Frame.Body.Kind !== "Request")
		return undefined;

	const Frame = Result.Frame.Body;

	// Document deltas are JSON-argument frames (types 1/2).
	if (Frame.MessageType !== 1 && Frame.MessageType !== 2) {
		return undefined;
	}

	if (Frame.Method !== "$acceptDocumentsAndEditorsDelta") return undefined;

	const Delta = Frame.Arguments[0];

	if (!Delta || typeof Delta !== "object") return undefined;

	const Added: string[] = [];

	const RemovedKeys: string[] = [];

	const Candidate = Delta as {
		addedDocuments?: unknown;

		removedDocuments?: unknown;
	};

	if (Array.isArray(Candidate.addedDocuments)) {
		for (const Document of Candidate.addedDocuments) {
			const Key = KeyOfRelayedDocument(
				(Document as { uri?: unknown } | null)?.uri,
			);

			if (Key) Added.push(Key);
		}
	}

	if (Array.isArray(Candidate.removedDocuments)) {
		for (const Resource of Candidate.removedDocuments) {
			const Key = KeyOfRelayedDocument(Resource);

			if (Key) RemovedKeys.push(Key);
		}
	}

	return Added.length > 0 || RemovedKeys.length > 0
		? { Added, Removed: RemovedKeys }
		: undefined;
};

const WakeWaiters = (Key: string, Status: DocumentReadiness): void => {
	const Bucket = Waiters.get(Key);

	if (!Bucket) return;

	Waiters.delete(Key);

	for (const Wake of Bucket) {
		try {
			Wake(Status);
		} catch {
			/* swallow-policy: justified best-effort waiter notification during cleanup */
		}
	}
};

/** Marks one document added to the ext host (direct reverse-route path). */
export const MarkRelayedDocumentAdded = (Value: any): void => {
	const Key = KeyOfRelayedDocument(Value);

	if (!Key) return;

	Removed.delete(Key);

	Delivered.add(Key);

	WakeWaiters(Key, "Delivered");
};

/** Marks one document removed from the ext host (direct reverse-route path). */
export const MarkRelayedDocumentRemoved = (Value: any): void => {
	const Key = KeyOfRelayedDocument(Value);

	if (!Key) return;

	Delivered.delete(Key);

	Removed.add(Key);

	WakeWaiters(Key, "Removed");
};

/** Observes a frame before it is written/queued. */
export const NoteQueuedRelayedFrame = (
	Bytes: Uint8Array,

	Inspected?: RelayedDocumentDelta,
): void => {
	const Delta = Inspected ?? InspectRelayedDocumentFrame(Bytes);

	if (!Delta) return;

	for (const Key of Delta.Removed) {
		Delivered.delete(Key);

		Removed.add(Key);
	}

	// A queued add clears a stale Removed state but is not delivered until it
	// is actually written to the ext-host socket.
	for (const Key of Delta.Added) Removed.delete(Key);
};

/** Marks a frame's added documents delivered after it was written to the socket. */
export const ConfirmDeliveredRelayedFrame = (
	Bytes: Uint8Array,

	Inspected?: RelayedDocumentDelta,
): void => {
	const Delta = Inspected ?? InspectRelayedDocumentFrame(Bytes);

	if (!Delta) return;

	for (const Key of Delta.Removed) {
		Delivered.delete(Key);

		Removed.add(Key);

		WakeWaiters(Key, "Removed");
	}

	for (const Key of Delta.Added) {
		Removed.delete(Key);

		Delivered.add(Key);

		WakeWaiters(Key, "Delivered");
	}
};

/** Clears delivered/removed state for a new ext-host session. */
export const ResetDocumentRelayReadiness = (): void => {
	Delivered.clear();

	Removed.clear();
};

/**
 * Reports whether the ext host has a document. Unknown waits up to the budget
 * for an add delta; Removed waits a short grace for a re-add before reporting
 * Removed.
 */
export const WaitForRelayedDocument = (
	Key: string,

	BudgetMilliseconds: number = 1000,

	Clock: Clock = SystemClock,
): Promise<DocumentReadiness> => {
	if (Delivered.has(Key)) return Promise.resolve("Delivered");

	const WaitMilliseconds = Removed.has(Key)
		? Math.min(BudgetMilliseconds, RemovedGraceMilliseconds)
		: BudgetMilliseconds;

	return new Promise<DocumentReadiness>((Resolve) => {
		let Settled = false;

		let Timer: Timer | undefined;

		const Finish = (Status: DocumentReadiness): void => {
			if (Settled) return;

			Settled = true;

			Timer?.Cancel();

			const Bucket = Waiters.get(Key);

			if (Bucket) {
				Bucket.delete(Wake);

				if (Bucket.size === 0) Waiters.delete(Key);
			}

			Resolve(Status);
		};

		const Wake = (Status: DocumentReadiness): void => {
			Finish(Status);
		};

		let Bucket = Waiters.get(Key);

		if (!Bucket) {
			Bucket = new Set();

			Waiters.set(Key, Bucket);
		}

		Bucket.add(Wake);

		const Evaluate = (): void => {
			if (Delivered.has(Key)) {
				Finish("Delivered");
			} else if (Removed.has(Key)) {
				Finish("Removed");
			} else {
				Finish("Unknown");
			}
		};

		Timer = ScheduleTimeout(Clock, Evaluate, WaitMilliseconds);

		if (!Timer.IsActive()) Evaluate();
	});
};
