/**
 * # Cocoon/Source/Configuration/Variants/Value/TransportVariants.ts: extension-host transport variant mapping.
 *
 * @module Variants/Value/TransportVariants
 */

import type TransportRow from "../Interface/TransportRow.js";

/** Every extension-host transport variant, preserved as a mapping. */
const TransportVariants: Readonly<Record<string, TransportRow>> = {

	Bridge: {
		Name: "Bridge",

		Reason: "generated MainContext forwarding through Protocol/Relay (R24 NodeBridge)",

		Supported: true,
	},

	InheritedSocket: {
		Name: "InheritedSocket",

		Reason: "inherited socket fd (LAND_EXTHOST_FD/VSCODE_EXTHOST_FD) wrapped as net.Socket({fd}); missing fd refuses Cocoon:Transport:InheritedSocket:MissingFd",

		Supported: true,
	},

	MessagePort: {
		Name: "MessagePort",

		Reason: "MessagePort transport over worker_threads MessageChannel (WebWorker hosting; VSCODE_WILL_SEND_MESSAGE_PORT handshake)",

		Supported: true,
	},

	Pipe: {
		Name: "Pipe",

		Reason: "Cocoon listens on a named pipe/socket (Protocol/Socket, VSCODE_EXTHOST_IPC_HOOK, LAND_EXTHOST_SOCKET override)",

		Supported: true,
	},

	Stdio: {
		Name: "Stdio",

		Reason: "length-prefixed (4-byte big-endian) frames over child stdin/stdout with a MessagePort shim (stderr logs)",

		Supported: true,
	},
};

export default TransportVariants;
