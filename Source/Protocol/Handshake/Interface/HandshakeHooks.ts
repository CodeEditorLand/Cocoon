/**
 * # Cocoon/Source/Protocol/Handshake/Interface/HandshakeHooks.ts: callbacks the composition root supplies.
 *
 * @module Protocol/Handshake/Interface/HandshakeHooks
 */

/** Callbacks the composition root supplies to the handshake. */
export default interface HandshakeHooks {

	/** Whether the message is the extension host `Ready` signal. */
	IsReady(Message: unknown): boolean;

	/** Whether the message is the extension host `Initialized` signal. */
	IsInitialized(Message: unknown): boolean;

	/** Sends the synthesized init data to the extension host. */
	SendInitData(): void;

	/** Creates the RPC protocol, registers handlers and drives the ext host. */
	StartRPC(): void;
}
