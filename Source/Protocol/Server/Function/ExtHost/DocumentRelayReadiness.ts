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
 * - `NoteQueuedRelayedFrame(Bytes)`: observes a renderer frame before it is
 *   written or queued; `removedDocuments` move keys to the Removed state,
 *   `addedDocuments` clear a previous Removed state (the add is in flight).
 * - `ConfirmDeliveredRelayedFrame(Bytes)`: called after a frame has been
 *   written to the ext-host socket; `addedDocuments` become Delivered and wake
 *   waiting provider requests, `removedDocuments` become Removed.
 * - `MarkRelayedDocumentAdded(Value)` / `MarkRelayedDocumentRemoved(Value)`:
 *   same transitions for documents added/removed through Cocoon's own reverse
 *   routes (`$acceptModelAdded` / `$acceptModelRemoved`) rather than the
 *   renderer frame relay.
 * - `WaitForRelayedDocument(Key, BudgetMilliseconds?) -> Promise<DocumentReadiness>`:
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
 */

const MethodDecoder = new TextDecoder();

const DocumentDeltaMethod = "$acceptDocumentsAndEditorsDelta";

const DefaultBudgetMilliseconds = 1000;

/** Time a Removed document is given to be re-added before provider calls skip. */
const RemovedGraceMilliseconds = 60;

export type DocumentReadiness = "Delivered" | "Removed" | "Unknown";

const Delivered = new Set<string>();

const Removed = new Set<string>();

const Waiters = new Map<string, Set<(Status: DocumentReadiness) => void>>();

const NormalizePath = (Path: string): string => {
	let Decoded = Path;

	try {
		Decoded = decodeURIComponent(Path);
	} catch {
		/* keep raw path */
	}

	let Normalized = Decoded.replace(/\\/g, "/");

	if (/^\/[A-Za-z]:/.test(Normalized)) {
		Normalized = "/" + Normalized[1]!.toLowerCase() + Normalized.slice(2);
	}

	return Normalized;
};

/** Canonical key for a URI string, URI components or tagged URI. */
export const KeyOfRelayedDocument = (Value: any): string | undefined => {
	if (typeof Value === "string") {
		if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(Value)) return undefined;

		try {
			const Parsed = new URL(Value);

			return `${Parsed.protocol.replace(/:$/, "").toLowerCase()}://${Parsed.host}${NormalizePath(Parsed.pathname)}${Parsed.search}${Parsed.hash}`;
		} catch {
			return undefined;
		}
	}

	if (Value && typeof Value === "object") {
		if (
			typeof Value.scheme === "string" &&
			typeof Value.path === "string"
		) {
			const Authority =
				typeof Value.authority === "string" ? Value.authority : "";

			const Query =
				typeof Value.query === "string" && Value.query.length > 0
					? `?${Value.query}`
					: "";

			const Fragment =
				typeof Value.fragment === "string" && Value.fragment.length > 0
					? `#${Value.fragment}`
					: "";

			return `${Value.scheme.toLowerCase()}://${Authority}${NormalizePath(Value.path)}${Query}${Fragment}`;
		}

		if (typeof Value.external === "string") {
			return KeyOfRelayedDocument(Value.external);
		}

		if (typeof Value.href === "string") {
			return KeyOfRelayedDocument(Value.href);
		}
	}

	return undefined;
};

const ReadUInt32 = (Bytes: Uint8Array, Offset: number): number =>
	((Bytes[Offset]! << 24) |
		(Bytes[Offset + 1]! << 16) |
		(Bytes[Offset + 2]! << 8) |
		Bytes[Offset + 3]!) >>>
	0;

type RelayedDocumentDelta = { Added: string[]; Removed: string[] };

const InspectFrame = (Bytes: Uint8Array): RelayedDocumentDelta | undefined => {
	// Only JSON-argument request frames carry `$acceptDocumentsAndEditorsDelta`.
	const Type = Bytes[0] ?? 0;

	if (Type !== 1 && Type !== 2) return undefined;

	if (Bytes.length < 7) return undefined;

	// Wire layout: type(1) + req(4) + rpcId(1) + methodLength(1) + method
	// bytes + argsLength(4) + args JSON.
	const MethodLength = Bytes[6] ?? 0;

	if (MethodLength === 0 || Bytes.length < 7 + MethodLength + 4) {
		return undefined;
	}

	if (
		MethodDecoder.decode(Bytes.subarray(7, 7 + MethodLength)) !==
		DocumentDeltaMethod
	) {
		return undefined;
	}

	const ArgsOffset = 7 + MethodLength;

	const ArgsLength = ReadUInt32(Bytes, ArgsOffset);

	const ArgsStart = ArgsOffset + 4;

	if (Bytes.length < ArgsStart + ArgsLength) return undefined;

	let Args: any;

	try {
		Args = JSON.parse(
			MethodDecoder.decode(
				Bytes.subarray(ArgsStart, ArgsStart + ArgsLength),
			),
		);
	} catch {
		return undefined;
	}

	const Delta = Array.isArray(Args) ? Args[0] : Args;

	if (!Delta || typeof Delta !== "object") return undefined;

	const Added: string[] = [];

	const RemovedKeys: string[] = [];

	if (Array.isArray(Delta.addedDocuments)) {
		for (const Document of Delta.addedDocuments) {
			const Key = KeyOfRelayedDocument(Document?.uri);

			if (Key) Added.push(Key);
		}
	}

	if (Array.isArray(Delta.removedDocuments)) {
		for (const Resource of Delta.removedDocuments) {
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
			/* waiter cleanup is best-effort */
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
export const NoteQueuedRelayedFrame = (Bytes: Uint8Array): void => {
	const Delta = InspectFrame(Bytes);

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
export const ConfirmDeliveredRelayedFrame = (Bytes: Uint8Array): void => {
	const Delta = InspectFrame(Bytes);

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

	BudgetMilliseconds: number = DefaultBudgetMilliseconds,
): Promise<DocumentReadiness> => {
	if (Delivered.has(Key)) return Promise.resolve("Delivered");

	const AlreadyRemoved = Removed.has(Key);

	const WaitMilliseconds = AlreadyRemoved
		? Math.min(BudgetMilliseconds, RemovedGraceMilliseconds)
		: BudgetMilliseconds;

	return new Promise<DocumentReadiness>((Resolve) => {
		let Settled = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = (Status: DocumentReadiness): void => {
			if (Settled) return;

			Settled = true;

			if (Timer !== undefined) clearTimeout(Timer);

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

		Timer = setTimeout(() => {
			if (Delivered.has(Key)) {
				Finish("Delivered");
			} else if (Removed.has(Key)) {
				Finish("Removed");
			} else {
				Finish("Unknown");
			}
		}, WaitMilliseconds);
	});
};
