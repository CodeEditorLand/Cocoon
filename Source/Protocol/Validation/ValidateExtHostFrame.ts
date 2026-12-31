/**
 * # Cocoon/Source/Protocol/Validation/ValidateExtHostFrame.ts: pure validator for raw ext-host RPCProtocol frames.
 *
 * @module Protocol/Validation/ValidateExtHostFrame
 *
 * ## Contract
 *
 * - `ValidateExtHostFrame(Bytes, Limit?)` validates one serialized VS Code
 *   `RPCProtocol` message (wire layout from upstream
 *   `workbench/services/extensions/common/rpcProtocol.ts`, message types
 *   1-12) and returns `{ Accept: true, Frame, Diagnostics: [] }` or
 *   `{ Accept: false, Diagnostics }`. It never throws for any input, including
 *   non-`Uint8Array` values.
 * - Type 1/2 request: `type(1) + req(4 BE) + rpcId(1) + methodLength(1) +
 *   method UTF-8 + argsLength(4 BE) + args JSON`. Method must be non-empty,
 *   valid UTF-8 without control characters; args must be valid UTF-8 JSON
 *   whose top-level value is an array.
 * - Type 3/4 request: same header + mixed array (`count(1)` then per argument
 *   `type(1)` and payload: 1 = JSON long string, 2 = VSBuffer long buffer,
 *   3 = serialized object with buffers, 4 = undefined).
 * - Type 5/6/7/12: exactly the 5-byte header. Type 8: one long buffer. Type 9
 *   and 11: one JSON long string. Type 10: buffer count(4 BE), JSON long
 *   string, then that many long buffers.
 * - Every payload must end exactly at the frame end (`TrailingBytes`
 *   otherwise); every declared length is checked against the remaining bytes
 *   and against `FrameLimit` before decoding.
 * - Parsed JSON is scanned iteratively for depth (`MaxJSONDepth`) and
 *   forbidden keys (`ForbiddenJSONKeys`, prototype-pollution guard).
 *
 * ## Limits
 *
 * - `SerializedObjectWithBuffers` arguments and type-10 replies are validated
 *   structurally, but buffer references are not restored into the parsed value;
 *   type-10 buffers are returned separately in `Frame.Buffers`.
 * - `ReplyErrError` returns the parsed JSON value, not an `Error` instance.
 * - Binary buffer values are `Uint8Array` views over the input frame.
 */

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

import {
	CreateFrameDiagnostic,
	type FrameDiagnostic,
	type FrameDiagnosticCode,
} from "./FrameDiagnostic.js";

import { ResolveFrameLimit, type FrameLimit } from "./FrameLimit.js";

import {
	CreateValidatedExtHostFrame,
	type ValidatedExtHostFrame,
} from "./ValidatedExtHostFrame.js";

export type ValidateExtHostFrameResult =
	| {
			readonly Accept: true;

			readonly Frame: ValidatedExtHostFrame;

			readonly Diagnostics: readonly [];
	  }
	| {
			readonly Accept: false;

			readonly Diagnostics: readonly FrameDiagnostic[];
	  };

const UTF8Decoder = new TextDecoder("utf-8", { fatal: true });

const ErrorAt = (
	Code: FrameDiagnosticCode,

	Offset: number,

	Message: string,
): FrameDiagnostic => CreateFrameDiagnostic(Code, Offset, Message);

const Reject = (
	...Diagnostics: FrameDiagnostic[]
): ValidateExtHostFrameResult => ({ Accept: false, Diagnostics });

const HasBytes = (Length: number, Offset: number, Size: number): boolean =>
	Offset >= 0 && Size >= 0 && Offset <= Length - Size;

const ReadUInt32BE = (Bytes: Uint8Array, Offset: number): number =>
	Bytes[Offset]! * 0x1000000 +
	((Bytes[Offset + 1]! << 16) |
		(Bytes[Offset + 2]! << 8) |
		Bytes[Offset + 3]!);

const DecodeUTF8 = (Bytes: Uint8Array): string | undefined => {
	try {
		return UTF8Decoder.decode(Bytes);
	} catch {
		/* swallow-policy: justified expected invalid UTF-8 decode fallback */
		return undefined;
	}
};

interface ParsedJSON {
	readonly Value?: unknown;

	readonly Diagnostic?: FrameDiagnostic;
}

const ParseJSONText = (
	Text: string,

	Limit: FrameLimit,

	Offset: number,

	MalformedCode: "MalformedJSON" | "MalformedReplyJSON",
): ParsedJSON => {
	const Decoded = DecodeBoundaryJSON(Text, {
		ForbiddenKeys: Limit.ForbiddenJSONKeys,
		MaxArrayLength: Number.MAX_SAFE_INTEGER,
		MaxBytes: Limit.MaxArgumentBytes,
		MaxDepth: Limit.MaxJSONDepth,
		MaxNodes: Number.MAX_SAFE_INTEGER,
		MaxObjectKeys: Number.MAX_SAFE_INTEGER,
		MaxStringLength: Number.MAX_SAFE_INTEGER,
	});

	if (Decoded.Accept) return { Value: Decoded.Value };

	const Diagnostic = Decoded.Diagnostic;

	if (Diagnostic.Body.Code === "MalformedJSON") {
		return {
			Diagnostic: ErrorAt(
				MalformedCode,

				Offset,

				"payload is not valid JSON",
			),
		};
	}

	if (Diagnostic.Body.Code === "DepthExceeded") {
		return {
			Diagnostic: ErrorAt(
				"JSONDepthExceeded",

				Offset,

				`JSON depth exceeds limit ${Limit.MaxJSONDepth}`,
			),
		};
	}

	if (Diagnostic.Body.Code === "ForbiddenKey") {
		return {
			Diagnostic: ErrorAt(
				"ForbiddenJSONKey",

				Offset,

				`JSON payload contains forbidden key "${Diagnostic.Body.Path.slice(Diagnostic.Body.Path.lastIndexOf(".") + 1)}"`,
			),
		};
	}

	if (Diagnostic.Body.Code === "SizeExceeded") {
		return {
			Diagnostic: ErrorAt(
				"ArgumentTooLong",

				Offset,

				`JSON payload exceeds limit ${Limit.MaxArgumentBytes}`,
			),
		};
	}

	return {
		Diagnostic: ErrorAt(MalformedCode, Offset, "payload is not valid JSON"),
	};
};

interface MethodResult {
	readonly Method?: string;

	readonly Diagnostic?: FrameDiagnostic;
}

const ReadMethod = (
	Bytes: Uint8Array,

	Offset: number,

	Limit: FrameLimit,
): MethodResult => {
	if (!HasBytes(Bytes.length, Offset, 1)) {
		return {
			Diagnostic: ErrorAt(
				"TruncatedRequest",

				Offset,

				"frame ends before method length",
			),
		};
	}

	const MethodLength = Bytes[Offset]!;

	const MethodOffset = Offset + 1;

	if (MethodLength === 0) {
		return {
			Diagnostic: ErrorAt(
				"EmptyMethod",

				Offset,

				"method length is zero",
			),
		};
	}

	if (MethodLength > Limit.MaxMethodBytes) {
		return {
			Diagnostic: ErrorAt(
				"MethodTooLong",

				Offset,

				`method length ${MethodLength} exceeds limit ${Limit.MaxMethodBytes}`,
			),
		};
	}

	if (!HasBytes(Bytes.length, MethodOffset, MethodLength)) {
		return {
			Diagnostic: ErrorAt(
				"TruncatedRequest",

				MethodOffset,

				`frame ends inside method (${MethodLength} declared bytes)`,
			),
		};
	}

	const Method = DecodeUTF8(
		Bytes.subarray(MethodOffset, MethodOffset + MethodLength),
	);

	if (Method === undefined) {
		return {
			Diagnostic: ErrorAt(
				"InvalidUTF8Method",

				MethodOffset,

				"method is not valid UTF-8",
			),
		};
	}

	if (Method.trim().length === 0) {
		return {
			Diagnostic: ErrorAt(
				"InvalidMethodCharacter",

				MethodOffset,

				"method is blank",
			),
		};
	}

	for (let Index = 0; Index < Method.length; Index += 1) {
		const CodePoint = Method.charCodeAt(Index);

		if (CodePoint < 0x20 || CodePoint === 0x7f) {
			return {
				Diagnostic: ErrorAt(
					"InvalidMethodCharacter",

					MethodOffset,

					"method contains a control character",
				),
			};
		}
	}

	return { Method };
};

interface ReadStringResult {
	readonly Ok: boolean;

	readonly Value?: string;

	readonly Next?: number;

	readonly Diagnostic?: FrameDiagnostic;
}

const ReadLongString = (
	Bytes: Uint8Array,

	Offset: number,

	Limit: FrameLimit,

	TruncatedCode: FrameDiagnosticCode,

	InvalidUTF8Code: FrameDiagnosticCode,
): ReadStringResult => {
	if (!HasBytes(Bytes.length, Offset, 4)) {
		return {
			Diagnostic: ErrorAt(
				TruncatedCode,

				Offset,

				"frame ends before string length",
			),

			Ok: false,
		};
	}

	const ByteLength = ReadUInt32BE(Bytes, Offset);

	const Start = Offset + 4;

	if (ByteLength > Limit.MaxArgumentBytes) {
		return {
			Diagnostic: ErrorAt(
				"ArgumentTooLong",

				Offset,

				`string length ${ByteLength} exceeds limit ${Limit.MaxArgumentBytes}`,
			),

			Ok: false,
		};
	}

	if (!HasBytes(Bytes.length, Start, ByteLength)) {
		return {
			Diagnostic: ErrorAt(
				TruncatedCode,

				Start,

				`frame ends inside string (${ByteLength} declared bytes)`,
			),

			Ok: false,
		};
	}

	const Value = DecodeUTF8(Bytes.subarray(Start, Start + ByteLength));

	if (Value === undefined) {
		return {
			Diagnostic: ErrorAt(
				InvalidUTF8Code,

				Start,

				"string payload is not valid UTF-8",
			),

			Ok: false,
		};
	}

	return { Next: Start + ByteLength, Ok: true, Value };
};

interface ReadBufferResult {
	readonly Ok: boolean;

	readonly Value?: Uint8Array;

	readonly Next?: number;

	readonly Diagnostic?: FrameDiagnostic;
}

const ReadLongBuffer = (
	Bytes: Uint8Array,

	Offset: number,

	Limit: FrameLimit,

	TruncatedCode: FrameDiagnosticCode,
): ReadBufferResult => {
	if (!HasBytes(Bytes.length, Offset, 4)) {
		return {
			Diagnostic: ErrorAt(
				TruncatedCode,

				Offset,

				"frame ends before buffer length",
			),

			Ok: false,
		};
	}

	const ByteLength = ReadUInt32BE(Bytes, Offset);

	const Start = Offset + 4;

	if (ByteLength > Limit.MaxBufferBytes) {
		return {
			Diagnostic: ErrorAt(
				"BufferTooLarge",

				Offset,

				`buffer length ${ByteLength} exceeds limit ${Limit.MaxBufferBytes}`,
			),

			Ok: false,
		};
	}

	if (!HasBytes(Bytes.length, Start, ByteLength)) {
		return {
			Diagnostic: ErrorAt(
				TruncatedCode,

				Start,

				`frame ends inside buffer (${ByteLength} declared bytes)`,
			),

			Ok: false,
		};
	}

	return {
		Next: Start + ByteLength,

		Ok: true,

		Value: Bytes.subarray(Start, Start + ByteLength),
	};
};

const DecodeRequest = (
	Bytes: Uint8Array,

	MessageType: 1 | 2 | 3 | 4,

	RequestID: number,

	Limit: FrameLimit,
): ValidateExtHostFrameResult => {
	let Offset = 5;

	if (!HasBytes(Bytes.length, Offset, 1)) {
		return Reject(
			ErrorAt("TruncatedRequest", Offset, "frame ends before rpcId"),
		);
	}

	const RPCID = Bytes[Offset]!;

	Offset += 1;

	const MethodResult = ReadMethod(Bytes, Offset, Limit);

	if (MethodResult.Method === undefined) {
		return Reject(
			MethodResult.Diagnostic ??
				ErrorAt(
					"UnexpectedFailure",

					Offset,

					"method validation failed",
				),
		);
	}

	const MethodLength = Bytes[Offset]!;

	Offset += 1 + MethodLength;

	const Method = MethodResult.Method;

	if (MessageType === 1 || MessageType === 2) {
		if (!HasBytes(Bytes.length, Offset, 4)) {
			return Reject(
				ErrorAt(
					"TruncatedArguments",

					Offset,

					"frame ends before argument length",
				),
			);
		}

		const LengthOffset = Offset;

		const ArgumentLength = ReadUInt32BE(Bytes, Offset);

		Offset += 4;

		if (ArgumentLength > Limit.MaxArgumentBytes) {
			return Reject(
				ErrorAt(
					"ArgumentTooLong",

					LengthOffset,

					`argument length ${ArgumentLength} exceeds limit ${Limit.MaxArgumentBytes}`,
				),
			);
		}

		if (!HasBytes(Bytes.length, Offset, ArgumentLength)) {
			return Reject(
				ErrorAt(
					"TruncatedArguments",

					Offset,

					`frame ends inside arguments (${ArgumentLength} declared bytes)`,
				),
			);
		}

		const Text = DecodeUTF8(
			Bytes.subarray(Offset, Offset + ArgumentLength),
		);

		if (Text === undefined) {
			return Reject(
				ErrorAt(
					"InvalidUTF8Arguments",

					Offset,

					"argument payload is not valid UTF-8",
				),
			);
		}

		const Parsed = ParseJSONText(Text, Limit, Offset, "MalformedJSON");

		if (Parsed.Diagnostic) return Reject(Parsed.Diagnostic);

		if (!Array.isArray(Parsed.Value)) {
			return Reject(
				ErrorAt(
					"NonArrayArguments",

					Offset,

					"JSON arguments must be an array",
				),
			);
		}

		const End = Offset + ArgumentLength;

		if (End !== Bytes.length) {
			return Reject(
				ErrorAt(
					"TrailingBytes",

					End,

					`${Bytes.length - End} trailing byte(s) after arguments`,
				),
			);
		}

		return {
			Accept: true,

			Diagnostics: [],

			Frame: CreateValidatedExtHostFrame({
				Arguments: Parsed.Value,

				Kind: "Request",

				MessageType,

				Method,

				RPCID,

				RequestID,
			}),
		};
	}

	if (!HasBytes(Bytes.length, Offset, 1)) {
		return Reject(
			ErrorAt(
				"TruncatedArguments",

				Offset,

				"frame ends before mixed argument count",
			),
		);
	}

	const CountOffset = Offset;

	const ArgumentCount = Bytes[Offset]!;

	Offset += 1;

	if (ArgumentCount > Limit.MaxMixedArgumentCount) {
		return Reject(
			ErrorAt(
				"MixedArgumentCountExceeded",

				CountOffset,

				`mixed argument count ${ArgumentCount} exceeds limit ${Limit.MaxMixedArgumentCount}`,
			),
		);
	}

	const Arguments: unknown[] = [];

	for (let Index = 0; Index < ArgumentCount; Index += 1) {
		if (!HasBytes(Bytes.length, Offset, 1)) {
			return Reject(
				ErrorAt(
					"TruncatedArguments",

					Offset,

					`frame ends before mixed argument ${Index} type`,
				),
			);
		}

		const ArgumentTypeOffset = Offset;

		const ArgumentType = Bytes[Offset]!;

		Offset += 1;

		if (ArgumentType === 1) {
			const StringResult = ReadLongString(
				Bytes,

				Offset,

				Limit,

				"TruncatedArguments",

				"InvalidUTF8Arguments",
			);

			if (!StringResult.Ok || StringResult.Value === undefined) {
				return Reject(
					StringResult.Diagnostic ??
						ErrorAt(
							"UnexpectedFailure",

							ArgumentTypeOffset,

							"mixed string argument failed",
						),
				);
			}

			Offset = StringResult.Next!;

			const Parsed = ParseJSONText(
				StringResult.Value,

				Limit,

				ArgumentTypeOffset,

				"MalformedJSON",
			);

			if (Parsed.Diagnostic) return Reject(Parsed.Diagnostic);

			Arguments.push(Parsed.Value);
		} else if (ArgumentType === 2) {
			const BufferResult = ReadLongBuffer(
				Bytes,

				Offset,

				Limit,

				"TruncatedArguments",
			);

			if (!BufferResult.Ok || BufferResult.Value === undefined) {
				return Reject(
					BufferResult.Diagnostic ??
						ErrorAt(
							"UnexpectedFailure",

							ArgumentTypeOffset,

							"mixed buffer argument failed",
						),
				);
			}

			Offset = BufferResult.Next!;

			Arguments.push(BufferResult.Value);
		} else if (ArgumentType === 3) {
			if (!HasBytes(Bytes.length, Offset, 4)) {
				return Reject(
					ErrorAt(
						"TruncatedArguments",

						Offset,

						"frame ends before serialized buffer count",
					),
				);
			}

			const BufferCount = ReadUInt32BE(Bytes, Offset);

			const BufferCountOffset = Offset;

			Offset += 4;

			if (BufferCount > Limit.MaxBufferCount) {
				return Reject(
					ErrorAt(
						"BufferCountExceeded",

						BufferCountOffset,

						`buffer count ${BufferCount} exceeds limit ${Limit.MaxBufferCount}`,
					),
				);
			}

			const StringResult = ReadLongString(
				Bytes,

				Offset,

				Limit,

				"TruncatedArguments",

				"InvalidUTF8Arguments",
			);

			if (!StringResult.Ok || StringResult.Value === undefined) {
				return Reject(
					StringResult.Diagnostic ??
						ErrorAt(
							"UnexpectedFailure",

							ArgumentTypeOffset,

							"mixed serialized object failed",
						),
				);
			}

			Offset = StringResult.Next!;

			const Parsed = ParseJSONText(
				StringResult.Value,

				Limit,

				ArgumentTypeOffset,

				"MalformedJSON",
			);

			if (Parsed.Diagnostic) return Reject(Parsed.Diagnostic);

			for (
				let BufferIndex = 0;
				BufferIndex < BufferCount;
				BufferIndex += 1
			) {
				const BufferResult = ReadLongBuffer(
					Bytes,

					Offset,

					Limit,

					"TruncatedArguments",
				);

				if (!BufferResult.Ok) {
					return Reject(
						BufferResult.Diagnostic ??
							ErrorAt(
								"UnexpectedFailure",

								Offset,

								"mixed serialized buffer failed",
							),
					);
				}

				Offset = BufferResult.Next!;
			}

			Arguments.push(Parsed.Value);
		} else if (ArgumentType === 4) {
			Arguments.push(undefined);
		} else {
			return Reject(
				ErrorAt(
					"UnknownMixedArgumentType",

					ArgumentTypeOffset,

					`unknown mixed argument type ${ArgumentType}`,
				),
			);
		}
	}

	if (Offset !== Bytes.length) {
		return Reject(
			ErrorAt(
				"TrailingBytes",

				Offset,

				`${Bytes.length - Offset} trailing byte(s) after mixed arguments`,
			),
		);
	}

	return {
		Accept: true,

		Diagnostics: [],

		Frame: CreateValidatedExtHostFrame({
			Arguments,

			Kind: "Request",

			MessageType,

			Method,

			RPCID,

			RequestID,
		}),
	};
};

const DecodeReply = (
	Bytes: Uint8Array,

	MessageType: 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12,

	RequestID: number,

	Limit: FrameLimit,
): ValidateExtHostFrameResult => {
	if (
		MessageType === 5 ||
		MessageType === 6 ||
		MessageType === 7 ||
		MessageType === 12
	) {
		if (Bytes.length !== 5) {
			return Reject(
				ErrorAt(
					"TrailingBytes",

					5,

					`${Bytes.length - 5} trailing byte(s) after empty frame`,
				),
			);
		}

		if (MessageType === 5) {
			return {
				Accept: true,

				Diagnostics: [],

				Frame: CreateValidatedExtHostFrame({
					Kind: "Acknowledged",
					MessageType: 5,
					RequestID,
				}),
			};
		}

		if (MessageType === 6) {
			return {
				Accept: true,

				Diagnostics: [],

				Frame: CreateValidatedExtHostFrame({
					Kind: "Cancel",
					MessageType: 6,
					RequestID,
				}),
			};
		}

		if (MessageType === 7) {
			return {
				Accept: true,

				Diagnostics: [],

				Frame: CreateValidatedExtHostFrame({
					Kind: "ReplyOKEmpty",
					MessageType: 7,
					RequestID,
				}),
			};
		}

		return {
			Accept: true,

			Diagnostics: [],

			Frame: CreateValidatedExtHostFrame({
				Kind: "ReplyErrEmpty",
				MessageType: 12,
				RequestID,
			}),
		};
	}

	if (MessageType === 8) {
		const BufferResult = ReadLongBuffer(Bytes, 5, Limit, "TruncatedReply");

		if (!BufferResult.Ok || BufferResult.Value === undefined) {
			return Reject(
				BufferResult.Diagnostic ??
					ErrorAt("UnexpectedFailure", 5, "reply buffer failed"),
			);
		}

		if (BufferResult.Next !== Bytes.length) {
			return Reject(
				ErrorAt(
					"TrailingBytes",

					BufferResult.Next!,

					`${Bytes.length - BufferResult.Next!} trailing byte(s) after reply buffer`,
				),
			);
		}

		return {
			Accept: true,

			Diagnostics: [],

			Frame: CreateValidatedExtHostFrame({
				Kind: "ReplyOKVSBuffer",

				MessageType: 8,

				RequestID,

				Value: BufferResult.Value,
			}),
		};
	}

	if (MessageType === 9 || MessageType === 11) {
		const StringResult = ReadLongString(
			Bytes,

			5,

			Limit,

			"TruncatedReply",

			"InvalidUTF8Reply",
		);

		if (!StringResult.Ok || StringResult.Value === undefined) {
			return Reject(
				StringResult.Diagnostic ??
					ErrorAt("UnexpectedFailure", 5, "reply JSON failed"),
			);
		}

		if (StringResult.Next !== Bytes.length) {
			return Reject(
				ErrorAt(
					"TrailingBytes",

					StringResult.Next!,

					`${Bytes.length - StringResult.Next!} trailing byte(s) after reply JSON`,
				),
			);
		}

		const Parsed = ParseJSONText(
			StringResult.Value,

			Limit,

			5,

			"MalformedReplyJSON",
		);

		if (Parsed.Diagnostic) return Reject(Parsed.Diagnostic);

		if (MessageType === 9) {
			return {
				Accept: true,

				Diagnostics: [],

				Frame: CreateValidatedExtHostFrame({
					Kind: "ReplyOKJSON",

					MessageType: 9,

					RequestID,

					Value: Parsed.Value,
				}),
			};
		}

		return {
			Accept: true,

			Diagnostics: [],

			Frame: CreateValidatedExtHostFrame({
				Kind: "ReplyErrError",

				MessageType: 11,

				RequestID,

				Value: Parsed.Value,
			}),
		};
	}

	if (!HasBytes(Bytes.length, 5, 4)) {
		return Reject(
			ErrorAt(
				"TruncatedReply",

				5,

				"frame ends before reply buffer count",
			),
		);
	}

	const BufferCount = ReadUInt32BE(Bytes, 5);

	if (BufferCount > Limit.MaxBufferCount) {
		return Reject(
			ErrorAt(
				"BufferCountExceeded",

				5,

				`buffer count ${BufferCount} exceeds limit ${Limit.MaxBufferCount}`,
			),
		);
	}

	const StringResult = ReadLongString(
		Bytes,

		9,

		Limit,

		"TruncatedReply",

		"InvalidUTF8Reply",
	);

	if (!StringResult.Ok || StringResult.Value === undefined) {
		return Reject(
			StringResult.Diagnostic ??
				ErrorAt("UnexpectedFailure", 9, "reply JSON failed"),
		);
	}

	const Parsed = ParseJSONText(
		StringResult.Value,

		Limit,

		9,

		"MalformedReplyJSON",
	);

	if (Parsed.Diagnostic) return Reject(Parsed.Diagnostic);

	let Cursor = StringResult.Next!;

	const Buffers: Uint8Array[] = [];

	for (let Index = 0; Index < BufferCount; Index += 1) {
		const BufferResult = ReadLongBuffer(
			Bytes,

			Cursor,

			Limit,

			"TruncatedReply",
		);

		if (!BufferResult.Ok || BufferResult.Value === undefined) {
			return Reject(
				BufferResult.Diagnostic ??
					ErrorAt(
						"UnexpectedFailure",

						Cursor,

						"reply buffer failed",
					),
			);
		}

		Cursor = BufferResult.Next!;

		Buffers.push(BufferResult.Value);
	}

	if (Cursor !== Bytes.length) {
		return Reject(
			ErrorAt(
				"TrailingBytes",

				Cursor,

				`${Bytes.length - Cursor} trailing byte(s) after reply buffers`,
			),
		);
	}

	return {
		Accept: true,

		Diagnostics: [],

		Frame: CreateValidatedExtHostFrame({
			Buffers,

			Kind: "ReplyOKJSONWithBuffers",

			MessageType: 10,

			RequestID,

			Value: Parsed.Value,
		}),
	};
};

/**
 * Validates one raw ext-host RPCProtocol frame. Pure: reads `Bytes` only,
 * keeps no state, and never throws.
 */
export const ValidateExtHostFrame = (
	Bytes: unknown,

	Limit?: Partial<FrameLimit>,
): ValidateExtHostFrameResult => {
	try {
		if (!(Bytes instanceof Uint8Array)) {
			return Reject(
				ErrorAt(
					"InvalidInput",

					0,

					"frame must be a Uint8Array",
				),
			);
		}

		const Resolved = ResolveFrameLimit(Limit);

		if (Bytes.length === 0) {
			return Reject(ErrorAt("EmptyFrame", 0, "frame is empty"));
		}

		if (Bytes.length > Resolved.MaxFrameBytes) {
			return Reject(
				ErrorAt(
					"FrameTooLarge",

					Resolved.MaxFrameBytes,

					`frame is ${Bytes.length} bytes, limit is ${Resolved.MaxFrameBytes}`,
				),
			);
		}

		if (Bytes.length < 5) {
			return Reject(
				ErrorAt(
					"TruncatedHeader",

					Bytes.length,

					"frame ends before the 5-byte header",
				),
			);
		}

		const MessageType = Bytes[0]!;

		const RequestID = ReadUInt32BE(Bytes, 1);

		if (
			MessageType === 1 ||
			MessageType === 2 ||
			MessageType === 3 ||
			MessageType === 4
		) {
			return DecodeRequest(Bytes, MessageType, RequestID, Resolved);
		}

		if (MessageType >= 5 && MessageType <= 12) {
			return DecodeReply(
				Bytes,

				MessageType as 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12,

				RequestID,

				Resolved,
			);
		}

		return Reject(
			ErrorAt(
				"UnsupportedMessageType",

				0,

				`unsupported message type ${MessageType}`,
			),
		);
	} catch (Failure: unknown) {
		return Reject(
			ErrorAt(
				"UnexpectedFailure",

				-1,

				Failure instanceof Error
					? `frame validation failed: ${Failure.message}`
					: "frame validation failed",
			),
		);
	}
};

export default ValidateExtHostFrame;
