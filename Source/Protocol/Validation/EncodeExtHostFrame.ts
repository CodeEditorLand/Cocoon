/**
 * # Cocoon/Source/Protocol/Validation/EncodeExtHostFrame.ts: encoder and header patcher for raw ext-host RPCProtocol frames.
 *
 * @module Protocol/Validation/EncodeExtHostFrame
 *
 * ## Contract
 *
 * - `EncodeExtHostRequestFrame(RequestID, RPCID, Method, Arguments)` writes one
 *   JSON-argument request frame (message type 1) in the exact layout accepted
 *   by `ValidateExtHostFrame`: `type(1) + req(4 BE) + rpcId(1) +
 *   methodLength(1) + method UTF-8 + argsLength(4 BE) + args JSON`.
 * - `EncodeExtHostAcknowledgedFrame(RequestID)` writes the five-byte
 *   Acknowledged frame (type 5).
 * - `EncodeExtHostErrorReplyFrame(RequestID, Message, Name?)` writes one
 *   ReplyErrError frame (type 11) with the `$isError` JSON object the vanilla
 *   ext-host `RPCProtocol._receiveReplyErr` turns into an `Error`.
 * - `PatchExtHostFrameRequestID(Bytes, RequestID)` returns a copy of `Bytes`
 *   with the big-endian request ID in bytes 1-4 replaced, so one renderer reply
 *   can settle every ext-host request folded into it without re-encoding the
 *   payload.
 *
 * ## Limits
 *
 * - Only type-1 JSON request frames are encoded; the raw relay coalescer never
 *   re-encodes mixed-argument (type 3/4) or cancellation-bearing (type 2/4)
 *   requests. Method names are bounded by the one-byte length field, matching
 *   the validator.
 */

const TextEncoderInstance = new TextEncoder();

const WriteUInt32BE = (
	Output: Uint8Array,
	Offset: number,
	Value: number,
): void => {
	Output[Offset] = (Value >>> 24) & 0xff;

	Output[Offset + 1] = (Value >>> 16) & 0xff;

	Output[Offset + 2] = (Value >>> 8) & 0xff;

	Output[Offset + 3] = Value & 0xff;
};

/** Encodes one JSON-argument request frame (message type 1). */
export const EncodeExtHostRequestFrame = (
	RequestID: number,

	RPCID: number,

	Method: string,

	Arguments: readonly unknown[],
): Uint8Array => {
	const MethodBytes = TextEncoderInstance.encode(Method);

	const ArgsBytes = TextEncoderInstance.encode(JSON.stringify(Arguments));

	const ArgsLengthOffset = 7 + MethodBytes.length;

	const Output = new Uint8Array(ArgsLengthOffset + 4 + ArgsBytes.length);

	Output[0] = 1;

	WriteUInt32BE(Output, 1, RequestID);

	Output[5] = RPCID & 0xff;

	Output[6] = MethodBytes.length;

	Output.set(MethodBytes, 7);

	WriteUInt32BE(Output, ArgsLengthOffset, ArgsBytes.length);

	Output.set(ArgsBytes, ArgsLengthOffset + 4);

	return Output;
};

/** Encodes the five-byte Acknowledged frame (message type 5). */
export const EncodeExtHostAcknowledgedFrame = (RequestID: number): Uint8Array => {
	const Output = new Uint8Array(5);

	Output[0] = 5;

	WriteUInt32BE(Output, 1, RequestID);

	return Output;
};

/** Encodes one ReplyErrError frame (message type 11) with a `$isError` payload. */
export const EncodeExtHostErrorReplyFrame = (
	RequestID: number,

	Message: string,

	Name = "Error",
): Uint8Array => {
	const PayloadBytes = TextEncoderInstance.encode(
		JSON.stringify({ $isError: true, message: Message, name: Name }),
	);

	const Output = new Uint8Array(5 + 4 + PayloadBytes.length);

	Output[0] = 11;

	WriteUInt32BE(Output, 1, RequestID);

	WriteUInt32BE(Output, 5, PayloadBytes.length);

	Output.set(PayloadBytes, 9);

	return Output;
};

/** Returns a copy of `Bytes` with the header request ID replaced. */
export const PatchExtHostFrameRequestID = (
	Bytes: Uint8Array,
	RequestID: number,
): Uint8Array => {
	const Output = Uint8Array.from(Bytes);

	if (Output.length >= 5) WriteUInt32BE(Output, 1, RequestID);

	return Output;
};
