/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port/Interface/MessagePortLike.ts: message-oriented byte transport shape.
 *
 * @module Bootstrap/Cocoon/Port/Interface/MessagePortLike
 */

/** Message-oriented byte transport used by the worker and stdio hosts. */
export default interface MessagePortLike {

	onMessage(Next: (Bytes: Uint8Array) => void): void;

	Send(Bytes: Uint8Array): void;

	Close?(): void;

	/** Subscribes to transport loss; called at most once by the transport. */
	onClose?(Next: () => void): void;
}
