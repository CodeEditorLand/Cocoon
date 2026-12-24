/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/DeliverWebviewMessage.ts: DeliverWebviewMessage.
 *
 * @module Protocol/Reverse/Webview/Function/DeliverWebviewMessage
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { CreateSerializableBuffers, NormalizeBufferList } from "../../../ReverseDefaults.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import SerializeMessage from "../../Core/Dispatch/Function/SerializeMessage.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import NoteWebviewMessage from "./NoteWebviewMessage.js";

/**
 * Delivers one webview message to `ExtHostWebviews.$onMessage`.
 *
 * Accepts `{ handle, message, buffers? }`, `[handle, message, buffers?]`, or
 * Sky's `{ message: { message, transfer | arrayBuffers } }` event wrapper.
 * Buffers are base64/number arrays on the wire and become real `VSBuffer`
 * entries inside `SerializableObjectWithBuffers`; an empty buffer list stays
 * `{ value: [] }`.
 */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Handle = Array.isArray(Payload)
		? HandleOf({ handle: Payload[0] }, Method)
		: HandleOf(Payload, Method);

	let RawMessage: any = Array.isArray(Payload)
		? Payload[1]
		: Payload?.message;

	let RawBuffers: any = Array.isArray(Payload)
		? Payload[2]
		: (Payload?.buffers ?? Payload?.buffer);

	if (
		RawMessage &&
		typeof RawMessage === "object" &&
		!Array.isArray(RawMessage)
	) {
		const HasMessage = Object.prototype.hasOwnProperty.call(
			RawMessage,

			"message",
		);

		const HasBuffers =
			Object.prototype.hasOwnProperty.call(RawMessage, "transfer") ||
			Object.prototype.hasOwnProperty.call(RawMessage, "arrayBuffers");

		if (HasMessage && HasBuffers) {
			RawBuffers =
				RawBuffers ?? RawMessage.transfer ?? RawMessage.arrayBuffers;

			RawMessage = RawMessage.message;
		}
	}

	const BytesList = NormalizeBufferList(RawBuffers);

	const Buffers = await CreateSerializableBuffers(BytesList);

	if (Buffers === undefined) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:WebviewBuffers:Unavailable:${Method}`,
		);
	}

	const Webviews = ProxyOf(State, "ExtHostWebviews");

	await Webviews.$onMessage(
		Handle,

		SerializeMessage(RawMessage),

		Buffers,
	);

	NoteWebviewMessage(State, Handle);
});
