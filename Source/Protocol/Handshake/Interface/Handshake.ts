/**
 * # Cocoon/Source/Protocol/Handshake/Interface/Handshake.ts: handshake state machine shape.
 *
 * @module Protocol/Handshake/Interface/Handshake
 */

import type Phase from "../Type/Phase.js";

/** Handshake state machine. */
export default interface Handshake {

	/** Current phase. */
	Phase(): Phase;

	/** Feeds one protocol message into the state machine. */
	OnMessage(Message: unknown): void;

	/** Clears any pending timeout timer. */
	Dispose(): void;
}
