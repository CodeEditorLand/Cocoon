/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/EncodeWebviewPostMessage.ts: normalizes `MainThreadWebviewsShape/$postMessage` into `{ handle, message, buffers }`.
 *
 * @module Protocol/Relay/Function/Method/EncodeWebviewPostMessage
 */

import EncodeBufferBase64 from "../../../ReverseDefaults/Function/EncodeBufferBase64.js";

/**
 * Normalizes `MainThreadWebviewsShape/$postMessage(handle, jsonMessage,
 * ...buffers)` into `{ handle, message, buffers: [base64...] }` so
 * extension-to-webview binary payloads survive the JSON/Tauri boundary.
 */
export default (
	Arguments: any[],
): {

	handle: any;

	message: any;

	buffers: string[];
} => {

	const Args = Array.isArray(Arguments) ? Arguments : [];

	const Buffers: string[] = [];

	for (let Index = 2; Index < Args.length; Index += 1) {
		const Encoded = EncodeBufferBase64(Args[Index]);

		if (Encoded !== undefined) Buffers.push(Encoded);
	}

	return { buffers: Buffers, handle: Args[0], message: Args[1] };
};
