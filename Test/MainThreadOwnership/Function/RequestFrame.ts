/**
 * # Cocoon/Test/MainThreadOwnership/Function/RequestFrame.ts: builds one simple-JSON RPCProtocol request frame for the raw relay filter tests.
 *
 * @module Test/MainThreadOwnership/Function/RequestFrame
 */

/** Builds one simple-JSON RPCProtocol request frame. */
export default (
	Method: string,

	Arguments: unknown[] = [],

	Type: number = 1,

	RequestID: number = 1,
): Uint8Array => {
	const MethodBytes = new TextEncoder().encode(Method);

	const ArgsBytes = new TextEncoder().encode(JSON.stringify(Arguments));

	const ArgsOffset = 7 + MethodBytes.length;

	const Frame = new Uint8Array(ArgsOffset + 4 + ArgsBytes.length);

	Frame[0] = Type;

	Frame[4] = RequestID & 0xff;

	Frame[5] = 1; // rpcId

	Frame[6] = MethodBytes.length;

	Frame.set(MethodBytes, 7);

	new DataView(Frame.buffer).setUint32(ArgsOffset, ArgsBytes.length, false);

	Frame.set(ArgsBytes, ArgsOffset + 4);

	return Frame;
};
