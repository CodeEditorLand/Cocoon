/**
 * # Cocoon/Source/Protocol/Server/Interface/ExtHostSink.ts: accepted ext-host connection surface used by the Mountain bridge.
 *
 * @module Protocol/Server/Interface/ExtHostSink
 */

/** Accepted ext-host connection surface used by the Mountain bridge. */
export default interface ExtHostSink {

	/** Writes one ext-host protocol frame to the accepted socket. */
	Send(Bytes: Uint8Array): void;

	/** Subscribes to frames received from the ext-host socket. */
	OnData(Next: (Bytes: Uint8Array) => void): void;
}
