/**
 * # Cocoon/Source/Protocol/Reply/Function/RouteExtHostFrame.ts: wraps one ext-host RPCProtocol listener with request correlation.
 *
 * @module Protocol/Reply/Function/RouteExtHostFrame
 */

import BeginExtHostRequest from "./BeginExtHostRequest.js";

import CancelExtHostRequest from "./CancelExtHostRequest.js";

import ReadExtHostFrameHeader from "./ReadExtHostFrameHeader.js";

import ShapeOfExtHostRPCID from "./ShapeOfExtHostRPCID.js";

import WithExtHostRequest from "./WithExtHostRequest.js";

/**
 * Records an incoming request/cancel before the RPCProtocol dispatches it so
 * the registered MainContext handler can read its request ID synchronously.
 */
export default (
	Message: unknown,

	Listener: (Message: unknown) => void,
): void => {
	const Header = ReadExtHostFrameHeader(Message);

	if (!Header) {
		Listener(Message);

		return;
	}

	if (Header.Body.Type >= 1 && Header.Body.Type <= 4) {
		const Shape =
			Header.Body.RPCID !== undefined
				? ShapeOfExtHostRPCID(Header.Body.RPCID)
				: undefined;

		WithExtHostRequest(
			BeginExtHostRequest(
				Header.Body.RequestID,

				Header.Body.Type,

				Header.Body.Method ?? "",

				Header.Body.RPCID,

				Shape,
			),

			() => Listener(Message),
		);

		return;
	}

	if (Header.Body.Type === 6) {
		CancelExtHostRequest(Header.Body.RequestID);
	}

	Listener(Message);
};
