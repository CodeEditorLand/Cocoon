/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/SendExtensionHostTerminate.ts: sends the vanilla ext-host Terminate frame through the RPC protocol.
 *
 * @module Protocol/ReverseDefaults/Function/SendExtensionHostTerminate
 */

import LoadBridgeRuntime from "./LoadBridgeRuntime.js";

/** Sends the vanilla ext-host `Terminate` frame through the RPC protocol. */
export default (async (RPC: any): Promise<boolean> => {
	const Runtime = await LoadBridgeRuntime();

	if (!Runtime) return false;

	const Protocol = RPC?._protocol ?? RPC?.protocol;

	if (!Protocol || typeof Protocol.send !== "function") return false;

	let Message: any;

	if (
		Runtime.MessageType &&
		typeof Runtime.createMessageOfType === "function"
	) {
		Message = Runtime.createMessageOfType(Runtime.MessageType.Terminate);
	} else if (Runtime.VSBuffer) {
		// Vanilla `createMessageOfType(Terminate)` writes byte 3 (see
		// `extensionHostProtocol.js` `isMessageOfType`); fall back to the raw
		// wire byte when only `VSBuffer` is available.
		Message = Runtime.VSBuffer.alloc(1);

		Message.writeUInt8(3, 0);
	} else {
		return false;
	}

	Protocol.send(Message);

	return true;
});
