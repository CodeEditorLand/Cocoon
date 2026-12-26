/**
 * # Cocoon/Source/Protocol/Handshake/Interface/HandshakeOptions.ts: optional timeout configuration.
 *
 * @module Protocol/Handshake/Interface/HandshakeOptions
 */

/** Optional timeout configuration for a handshake. */
export default interface HandshakeOptions {

	/** Milliseconds before a stalled handshake calls `OnTimeout`; `0` disables. */
	TimeoutMs?: number;

	/** Called once when the timeout elapses before the handshake reaches `rpc`. */
	OnTimeout?(): void;
}
