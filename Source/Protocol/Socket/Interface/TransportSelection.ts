/**
 * # Cocoon/Source/Protocol/Socket/Interface/TransportSelection.ts: runtime transport selection shape.
 *
 * @module Protocol/Socket/Interface/TransportSelection
 */

/** Runtime transport selection for the extension-host connection. */
export default interface TransportSelection {
	readonly Name: string;

	readonly Mode:
		| "Listen"
		| "InheritedFd"
		| "MessagePort"
		| "Stdio"
		| "Unsupported";

	readonly Supported: boolean;

	readonly Reason: string;
}
