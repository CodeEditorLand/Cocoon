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

	if (Header.Type >= 1 && Header.Type <= 4) {
		const Shape =
			Header.RPCID !== undefined
				? ShapeOfExtHostRPCID(Header.RPCID)

				: undefined;

		const Context = BeginExtHostRequest(
			Header.RequestID,

			Header.Type,

			Header.Method ?? "",

			Header.RPCID,

			Shape,
		);

		WithExtHostRequest(Context, () => Listener(Message));

		return;
	}

	if (Header.Type === 6) {
		CancelExtHostRequest(Header.RequestID);
	}

	Listener(Message);
};
