/**
 * # Cocoon/Source/Protocol/Reply/Interface/PendingRendererReply.ts: one pending renderer-reply wait.
 *
 * @module Protocol/Reply/Interface/PendingRendererReply
 */

import type { ReplyEnvelope } from "./ReplyEnvelope.js";

import type { ReplyRoute } from "./ReplyRoute.js";

/** One pending renderer-reply wait correlated by ext-host request ID. */
export interface PendingRendererReply {

	readonly RequestID: number;

	readonly Generation: number;

	readonly Surface: string;

	readonly Method: string;

	readonly Wire: string;

	readonly Route: ReplyRoute;

	/** Settles the wait from the renderer's decoded reply envelope. */
	readonly Settle: (Envelope: ReplyEnvelope) => void;

	/** Rejects the wait with a typed failure (timeout, cancellation, session change). */
	readonly Cancel: (Failure: unknown) => void;
}
