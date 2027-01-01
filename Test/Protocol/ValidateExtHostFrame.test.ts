/**
 * # Cocoon/Test/Protocol/ValidateExtHostFrame.test.ts: unit, round-trip, and fuzz/property tests for the shared ext-host frame validator and quarantine.
 *
 * @module Test/Protocol/ValidateExtHostFrame
 *
 * ## Contract
 *
 * - Valid RPCProtocol frames for all 12 message types round-trip through an
 *   independent reference encoder and `ValidateExtHostFrame`.
 * - Truncated, oversized, invalid-UTF8, malformed-JSON, prototype-polluting,
 *   deeply nested, unknown-type, and trailing-byte frames are rejected with
 *   structured diagnostics and never throw.
 * - `QuarantineExtHostFrame` and `CreateFrameQuarantine` keep bounded previews
 *   and deterministic fingerprints, evict oldest records, and never throw.
 */

import { describe, expect, it } from "vitest";

import { CreateFrameQuarantine } from "../../Source/Protocol/Validation/CreateFrameQuarantine.js";
import {
	CreateFrameDiagnostic,
	type FrameDiagnostic,
	type FrameDiagnosticBody,
} from "../../Source/Protocol/Validation/FrameDiagnostic.js";
import {
	DefaultFrameLimit,
	ResolveFrameLimit,
	type FrameLimit,
} from "../../Source/Protocol/Validation/FrameLimit.js";
import {
	FingerprintFrameBytes,
	QuarantineExtHostFrame,
} from "../../Source/Protocol/Validation/QuarantineExtHostFrame.js";
import type {
	ValidatedExtHostFrame,
	ValidatedRequestFrame,
} from "../../Source/Protocol/Validation/ValidatedExtHostFrame.js";
import ValidateExtHostFrame, {
	type ValidateExtHostFrameResult,
} from "../../Source/Protocol/Validation/ValidateExtHostFrame.js";

const Encoder = new TextEncoder();

const EncodeUTF8 = (Text: string): Uint8Array => Encoder.encode(Text);

const Concat = (...Parts: readonly Uint8Array[]): Uint8Array => {
	const Output = new Uint8Array(
		Parts.reduce((Sum, Part) => Sum + Part.length, 0),
	);

	let Offset = 0;

	for (const Part of Parts) {
		Output.set(Part, Offset);

		Offset += Part.length;
	}

	return Output;
};

const EncodeUInt32BE = (Value: number): Uint8Array =>
	new Uint8Array([
		(Value >>> 24) & 0xff,

		(Value >>> 16) & 0xff,

		(Value >>> 8) & 0xff,

		Value & 0xff,
	]);

const EncodeShortString = (Text: string): Uint8Array => {
	const Bytes = EncodeUTF8(Text);

	if (Bytes.length > 255) throw new Error("short string too long");

	return Concat(new Uint8Array([Bytes.length]), Bytes);
};

const EncodeLongString = (Text: string): Uint8Array => {
	const Bytes = EncodeUTF8(Text);

	return Concat(EncodeUInt32BE(Bytes.length), Bytes);
};

const EncodeLongBuffer = (Bytes: Uint8Array): Uint8Array =>
	Concat(EncodeUInt32BE(Bytes.length), Bytes);

const EncodeHeader = (Type: number, RequestID: number): Uint8Array =>
	Concat(new Uint8Array([Type]), EncodeUInt32BE(RequestID));

const EncodeRequest = (
	Method: string,

	ArgumentsJSON: string,

	Type: 1 | 2 = 1,

	RequestID: number = 0x01020304,

	RPCID: number = 9,
): Uint8Array =>
	Concat(
		EncodeHeader(Type, RequestID),

		new Uint8Array([RPCID]),

		EncodeShortString(Method),

		EncodeLongString(ArgumentsJSON),
	);

const EncodeJSONRequest = (
	Method: string,

	Arguments: readonly unknown[],

	Type: 1 | 2 = 1,

	RequestID: number = 0x01020304,

	RPCID: number = 9,
): Uint8Array =>
	EncodeRequest(
		Method,

		JSON.stringify(Arguments),

		Type,

		RequestID,

		RPCID,
	);

type MixedArgument =
	| { readonly Type: 1; readonly Value: unknown }
	| { readonly Type: 2; readonly Value: Uint8Array }
	| {
			readonly Type: 3;

			readonly Value: unknown;

			readonly Buffers: readonly Uint8Array[];
	  }
	| { readonly Type: 4 };

const EncodeMixedRequest = (
	Method: string,

	Arguments: readonly MixedArgument[],

	Type: 3 | 4 = 3,

	RequestID: number = 0x01020304,

	RPCID: number = 9,
): Uint8Array => {
	const Parts: Uint8Array[] = [
		EncodeHeader(Type, RequestID),

		new Uint8Array([RPCID]),

		EncodeShortString(Method),

		new Uint8Array([Arguments.length]),
	];

	for (const Argument of Arguments) {
		if (Argument.Type === 1) {
			Parts.push(
				new Uint8Array([1]),

				EncodeLongString(JSON.stringify(Argument.Value)),
			);
		} else if (Argument.Type === 2) {
			Parts.push(new Uint8Array([2]), EncodeLongBuffer(Argument.Value));
		} else if (Argument.Type === 3) {
			Parts.push(
				new Uint8Array([3]),

				EncodeUInt32BE(Argument.Buffers.length),

				EncodeLongString(JSON.stringify(Argument.Value)),
			);

			for (const Buffer of Argument.Buffers) {
				Parts.push(EncodeLongBuffer(Buffer));
			}
		} else {
			Parts.push(new Uint8Array([4]));
		}
	}

	return Concat(...Parts);
};

const EncodeEmptyReply = (
	Type: 5 | 6 | 7 | 12,

	RequestID: number = 0x01020304,
): Uint8Array => EncodeHeader(Type, RequestID);

const EncodeBufferReply = (
	Buffer: Uint8Array,

	RequestID: number = 0x01020304,
): Uint8Array => Concat(EncodeHeader(8, RequestID), EncodeLongBuffer(Buffer));

const EncodeJSONReply = (
	Type: 9 | 11,

	Value: unknown,

	RequestID: number = 0x01020304,
): Uint8Array =>
	Concat(
		EncodeHeader(Type, RequestID),

		EncodeLongString(JSON.stringify(Value)),
	);

const EncodeBufferListReply = (
	Value: unknown,

	Buffers: readonly Uint8Array[],

	RequestID: number = 0x01020304,
): Uint8Array => {
	const Parts: Uint8Array[] = [
		EncodeHeader(10, RequestID),

		EncodeUInt32BE(Buffers.length),

		EncodeLongString(JSON.stringify(Value)),
	];

	for (const Buffer of Buffers) Parts.push(EncodeLongBuffer(Buffer));

	return Concat(...Parts);
};

const ExpectAccept = (
	Result: ValidateExtHostFrameResult,
): ValidatedExtHostFrame => {
	if (!Result.Accept) {
		throw new Error(
			`expected accepted frame, got ${Result.Diagnostics.map(
				(Diagnostic) =>
					`${Diagnostic.Body.Code}: ${Diagnostic.Body.Message} @${Diagnostic.Body.Offset}`,
			).join("; ")}`,
		);
	}

	expect(Result.Diagnostics).toEqual([]);

	return Result.Frame;
};

const ExpectReject = (
	Result: ValidateExtHostFrameResult,
): readonly FrameDiagnostic[] => {
	if (Result.Accept) throw new Error("expected rejected frame");

	expect(Result.Diagnostics.length).toBeGreaterThan(0);

	for (const Diagnostic of Result.Diagnostics) {
		expect(typeof Diagnostic.Body.Code).toBe("string");

		expect(Diagnostic.Body.Severity).toBe("Error");

		expect(Number.isInteger(Diagnostic.Body.Offset)).toBe(true);

		expect(Diagnostic.Body.Offset).toBeGreaterThanOrEqual(-1);

		expect(typeof Diagnostic.Body.Message).toBe("string");

		expect(Diagnostic.Body.Message.length).toBeGreaterThan(0);
	}

	return Result.Diagnostics;
};

const AsRequest = (Frame: ValidatedExtHostFrame): ValidatedRequestFrame => {
	if (Frame.Body.Kind !== "Request") {
		throw new Error(`expected Request frame, got ${Frame.Body.Kind}`);
	}

	return Frame;
};

const ExpectCode = (
	Bytes: Uint8Array | unknown,

	Code: FrameDiagnosticBody["Code"],

	Limit?: Partial<FrameLimit>,
): readonly FrameDiagnostic[] => {
	const Diagnostics = ExpectReject(ValidateExtHostFrame(Bytes, Limit));

	expect(Diagnostics[0]!.Body.Code).toBe(Code);

	expect(Diagnostics[0]!.Body.Code).not.toBe("UnexpectedFailure");

	return Diagnostics;
};

const CreateRandom = (Seed: number): (() => number) => {
	let State = Seed >>> 0;

	return () => {
		State = (State + 0x6d2b79f5) >>> 0;

		let Value = State;

		Value = Math.imul(Value ^ (Value >>> 15), Value | 1);

		Value ^= Value + Math.imul(Value ^ (Value >>> 7), Value | 61);

		return ((Value ^ (Value >>> 14)) >>> 0) / 4294967296;
	};
};

const RandomInteger = (Random: () => number, Maximum: number): number =>
	Math.floor(Random() * Maximum);

const RandomBytes = (
	Random: () => number,

	Length: number,
): Uint8Array => {
	const Bytes = new Uint8Array(Length);

	for (let Index = 0; Index < Length; Index += 1) {
		Bytes[Index] = RandomInteger(Random, 256);
	}

	return Bytes;
};

const RandomMethod = (Random: () => number): string => {
	const Alphabet =
		"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$.";

	const Length = 1 + RandomInteger(Random, 40);

	let Method = Random() < 0.5 ? "$" : "";

	while (Method.length < Length) {
		Method += Alphabet[RandomInteger(Random, Alphabet.length)]!;
	}

	return Method;
};

const RandomJSONValue = (
	Random: () => number,

	Depth: number,
): unknown => {
	const Choice = RandomInteger(Random, Depth <= 0 ? 5 : 8);

	if (Choice === 0) return null;

	if (Choice === 1) return Random() < 0.5;

	if (Choice === 2) return RandomInteger(Random, 2000) - 1000;

	if (Choice === 3) return Math.round(Random() * 100000) / 100;

	if (Choice === 4) {
		const Words = ["alpha", "βeta", "🙂", 'a"b', "line\nbreak", ""];

		return Words[RandomInteger(Random, Words.length)]!;
	}

	if (Choice === 5) {
		return Array.from(
			{ length: RandomInteger(Random, 4) },

			() => RandomJSONValue(Random, Depth - 1),
		);
	}

	const Result: Record<string, unknown> = {};

	const Count = RandomInteger(Random, 4);

	for (let Index = 0; Index < Count; Index += 1) {
		Result[`key${Index}`] = RandomJSONValue(Random, Depth - 1);
	}

	return Result;
};

const SampleJSONArgs = [
	{
		addedDocuments: [
			{ uri: { path: "/work/α.ts", scheme: "file" }, versionId: 3 },
		],

		removedDocuments: [{ external: "file:///c%3A/old.ts" }],
	},

	"second",
];

const SampleMixedArgs: readonly MixedArgument[] = [
	{ Type: 1, Value: { handle: 7, name: "mixed" } },

	{ Type: 2, Value: new Uint8Array([0, 1, 2, 255]) },

	{
		Buffers: [new Uint8Array([9]), new Uint8Array([8, 7])],

		Type: 3,

		Value: { value: { a: 1 } },
	},

	{ Type: 4 },
];

/** One valid frame for every RPCProtocol message type (1-12). */
const ValidFrames: ReadonlyArray<{
	readonly Name: string;

	readonly Bytes: Uint8Array;
}> = [
	{
		Bytes: EncodeJSONRequest(
			"$acceptDocumentsAndEditorsDelta",

			SampleJSONArgs,

			1,
		),

		Name: "RequestJSONArgs",
	},

	{
		Bytes: EncodeJSONRequest(
			"$acceptDocumentsAndEditorsDelta",

			SampleJSONArgs,

			2,
		),

		Name: "RequestJSONArgsWithCancellation",
	},

	{
		Bytes: EncodeMixedRequest("$provideMixed", SampleMixedArgs, 3),

		Name: "RequestMixedArgs",
	},

	{
		Bytes: EncodeMixedRequest("$provideMixed", SampleMixedArgs, 4),

		Name: "RequestMixedArgsWithCancellation",
	},

	{ Bytes: EncodeEmptyReply(5), Name: "Acknowledged" },

	{ Bytes: EncodeEmptyReply(6), Name: "Cancel" },

	{ Bytes: EncodeEmptyReply(7), Name: "ReplyOKEmpty" },

	{
		Bytes: EncodeBufferReply(new Uint8Array([4, 5, 6])),

		Name: "ReplyOKVSBuffer",
	},

	{
		Bytes: EncodeJSONReply(9, { items: [1, 2], ok: true }),

		Name: "ReplyOKJSON",
	},

	{
		Bytes: EncodeBufferListReply({ refs: [0, 1] }, [
			new Uint8Array([1, 2]),

			new Uint8Array([3]),
		]),

		Name: "ReplyOKJSONWithBuffers",
	},

	{
		Bytes: EncodeJSONReply(11, { message: "boom", name: "Error" }),

		Name: "ReplyErrError",
	},

	{ Bytes: EncodeEmptyReply(12), Name: "ReplyErrEmpty" },
];

describe("ValidateExtHostFrame request decoding", () => {
	it("accepts JSON request frames (types 1 and 2) and decodes fields", () => {
		for (const Type of [1, 2] as const) {
			const Frame = AsRequest(
				ExpectAccept(
					ValidateExtHostFrame(
						EncodeJSONRequest(
							"$acceptDocumentsAndEditorsDelta",

							SampleJSONArgs,

							Type,

							0xdeadbeef,

							17,
						),
					),
				),
			);

			expect(Frame.Body.Kind).toBe("Request");

			expect(Frame.Body.MessageType).toBe(Type);

			expect(Frame.Body.RequestID).toBe(0xdeadbeef);

			expect(Frame.Body.RPCID).toBe(17);

			expect(Frame.Body.Method).toBe("$acceptDocumentsAndEditorsDelta");

			expect(Frame.Body.Arguments).toEqual(SampleJSONArgs);
		}
	});

	it("accepts mixed request frames (types 3 and 4) with every argument kind", () => {
		for (const Type of [3, 4] as const) {
			const Frame = AsRequest(
				ExpectAccept(
					ValidateExtHostFrame(
						EncodeMixedRequest(
							"$provideMixed",

							SampleMixedArgs,

							Type,

							0x0000002a,

							3,
						),
					),
				),
			);

			expect(Frame.Body.MessageType).toBe(Type);

			expect(Frame.Body.RequestID).toBe(42);

			expect(Frame.Body.RPCID).toBe(3);

			expect(Frame.Body.Method).toBe("$provideMixed");

			expect(Frame.Body.Arguments.length).toBe(4);

			expect(Frame.Body.Arguments[0]).toEqual({
				handle: 7,
				name: "mixed",
			});

			expect(Frame.Body.Arguments[1]).toBeInstanceOf(Uint8Array);

			expect(Array.from(Frame.Body.Arguments[1] as Uint8Array)).toEqual([
				0, 1, 2, 255,
			]);

			expect(Frame.Body.Arguments[2]).toEqual({ value: { a: 1 } });

			expect(Frame.Body.Arguments[3]).toBeUndefined();
		}
	});

	it("accepts an empty mixed argument list", () => {
		expect(
			AsRequest(
				ExpectAccept(
					ValidateExtHostFrame(
						EncodeMixedRequest("$noArguments", [], 3),
					),
				),
			).Arguments,
		).toEqual([]);
	});
});

describe("ValidateExtHostFrame reply decoding", () => {
	it("accepts every reply message type and decodes values", () => {
		const EmptyKinds: ReadonlyArray<[5 | 6 | 7 | 12, string]> = [
			[5, "Acknowledged"],
			[6, "Cancel"],
			[7, "ReplyOKEmpty"],
			[12, "ReplyErrEmpty"],
		];

		for (const [Type, Kind] of EmptyKinds) {
			const Frame = ExpectAccept(
				ValidateExtHostFrame(EncodeEmptyReply(Type, 99)),
			);

			expect(Frame.Body.Kind).toBe(Kind);

			expect(Frame.Body.MessageType).toBe(Type);

			expect(Frame.Body.RequestID).toBe(99);
		}

		const BufferFrame = ExpectAccept(
			ValidateExtHostFrame(
				EncodeBufferReply(new Uint8Array([4, 5, 6]), 8),
			),
		);

		expect(BufferFrame.Body.Kind).toBe("ReplyOKVSBuffer");

		if (BufferFrame.Body.Kind !== "ReplyOKVSBuffer")
			throw new Error("kind");

		expect(BufferFrame.Body.RequestID).toBe(8);

		expect(Array.from(BufferFrame.Body.Value)).toEqual([4, 5, 6]);

		const JSONFrame = ExpectAccept(
			ValidateExtHostFrame(
				EncodeJSONReply(9, { items: [1, 2], ok: true }, 10),
			),
		);

		expect(JSONFrame.Body.Kind).toBe("ReplyOKJSON");

		if (JSONFrame.Body.Kind !== "ReplyOKJSON") throw new Error("kind");

		expect(JSONFrame.Body.RequestID).toBe(10);

		expect(JSONFrame.Body.Value).toEqual({ items: [1, 2], ok: true });

		const ErrorFrame = ExpectAccept(
			ValidateExtHostFrame(
				EncodeJSONReply(11, { message: "boom", name: "Error" }, 11),
			),
		);

		expect(ErrorFrame.Body.Kind).toBe("ReplyErrError");

		if (ErrorFrame.Body.Kind !== "ReplyErrError") throw new Error("kind");

		expect(ErrorFrame.Body.Value).toEqual({
			message: "boom",
			name: "Error",
		});

		const BuffersFrame = ExpectAccept(
			ValidateExtHostFrame(
				EncodeBufferListReply(
					{ refs: [0, 1] },

					[new Uint8Array([1, 2]), new Uint8Array([3])],

					12,
				),
			),
		);

		expect(BuffersFrame.Body.Kind).toBe("ReplyOKJSONWithBuffers");

		if (BuffersFrame.Body.Kind !== "ReplyOKJSONWithBuffers") {
			throw new Error("kind");
		}

		expect(BuffersFrame.Body.RequestID).toBe(12);

		expect(BuffersFrame.Body.Value).toEqual({ refs: [0, 1] });

		expect(
			BuffersFrame.Body.Buffers.map((Buffer) => Array.from(Buffer)),
		).toEqual([[1, 2], [3]]);
	});

	it("accepts JSON reply primitives and null", () => {
		for (const Value of [null, true, 0, "text", [], {}]) {
			const Frame = ExpectAccept(
				ValidateExtHostFrame(EncodeJSONReply(9, Value)),
			);

			expect(Frame.Body.Kind).toBe("ReplyOKJSON");

			if (Frame.Body.Kind !== "ReplyOKJSON") throw new Error("kind");

			expect(Frame.Body.Value).toEqual(Value);
		}
	});
});

describe("ValidateExtHostFrame malformed input", () => {
	it("rejects non-Uint8Array input without throwing", () => {
		for (const Input of [
			null,

			undefined,

			0,

			"frame",

			{},

			[],

			new ArrayBuffer(5),

			new Uint16Array(4),
		]) {
			ExpectCode(Input, "InvalidInput");
		}
	});

	it("rejects empty and short headers", () => {
		ExpectCode(new Uint8Array(0), "EmptyFrame");

		for (const Length of [1, 2, 3, 4]) {
			ExpectCode(new Uint8Array(Length), "TruncatedHeader");
		}
	});

	it("rejects unsupported message types", () => {
		for (const Type of [0, 13, 127, 255]) {
			expect(
				ExpectCode(
					Concat(new Uint8Array([Type]), EncodeUInt32BE(1)),

					"UnsupportedMessageType",
				)[0]!.Body.Offset,
			).toBe(0);
		}
	});

	it("rejects every strict prefix of every valid frame type", () => {
		for (const { Name, Bytes } of ValidFrames) {
			for (let Prefix = 0; Prefix < Bytes.length; Prefix += 1) {
				expect(
					ExpectReject(
						ValidateExtHostFrame(Bytes.subarray(0, Prefix)),
					)[0]!.Body.Code,

					`${Name} prefix ${Prefix}`,
				).not.toBe("UnexpectedFailure");
			}
		}
	});

	it("rejects trailing bytes after every valid frame type", () => {
		for (const { Name, Bytes } of ValidFrames) {
			expect(
				ExpectCode(
					Concat(Bytes, new Uint8Array([0])),

					"TrailingBytes",
				)[0]!.Body.Code,

				Name,
			).toBe("TrailingBytes");
		}
	});

	it("rejects method defects", () => {
		ExpectCode(EncodeRequest("", "[]"), "EmptyMethod");

		ExpectCode(EncodeRequest("   ", "[]"), "InvalidMethodCharacter");

		ExpectCode(
			EncodeRequest("bad\nmethod", "[]"),

			"InvalidMethodCharacter",
		);

		ExpectCode(
			EncodeRequest("longMethod", "[]"),

			"MethodTooLong",

			{ MaxMethodBytes: 2 },
		);

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9, 10]),

				EncodeUTF8("$me"),
			),

			"TruncatedRequest",
		);

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9, 2, 0xff, 0xfe]),

				EncodeLongString("[]"),
			),

			"InvalidUTF8Method",
		);

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9, 8]),

				EncodeUInt32BE(0),
			),

			"TruncatedRequest",
		);
	});

	it("rejects malformed JSON argument payloads", () => {
		ExpectCode(EncodeRequest("$m", "[1,"), "MalformedJSON");

		ExpectCode(EncodeRequest("$m", ""), "MalformedJSON");

		ExpectCode(EncodeRequest("$m", '{"a":1}'), "NonArrayArguments");

		ExpectCode(EncodeRequest("$m", "null"), "NonArrayArguments");

		ExpectCode(EncodeRequest("$m", "42"), "NonArrayArguments");

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				EncodeUInt32BE(2),

				new Uint8Array([0xff, 0xfe]),
			),

			"InvalidUTF8Arguments",
		);
	});

	it("rejects oversized declarations and configured limits", () => {
		const Valid = EncodeJSONRequest("$m", [1, 2, 3, 4, 5]);

		ExpectCode(Valid, "FrameTooLarge", { MaxFrameBytes: Valid.length - 1 });

		ExpectAccept(
			ValidateExtHostFrame(Valid, { MaxFrameBytes: Valid.length }),
		);

		ExpectCode(Valid, "ArgumentTooLong", { MaxArgumentBytes: 4 });

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				EncodeUInt32BE(0xffffffff),

				EncodeUTF8("[]"),
			),

			"ArgumentTooLong",
		);

		ExpectCode(
			Concat(
				EncodeHeader(1, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				EncodeUInt32BE(100),

				EncodeUTF8("[1]"),
			),

			"TruncatedArguments",
		);

		ExpectCode(
			Concat(EncodeHeader(8, 1), EncodeUInt32BE(0xffffffff)),

			"BufferTooLarge",
		);

		ExpectCode(
			Concat(
				EncodeHeader(10, 1),

				EncodeUInt32BE(DefaultFrameLimit.MaxBufferCount + 1),

				EncodeLongString("{}"),
			),

			"BufferCountExceeded",
		);
	});

	it("rejects mixed argument defects", () => {
		ExpectCode(
			EncodeMixedRequest("$m", [{ Type: 1, Value: { a: 1 } }], 3),

			"MixedArgumentCountExceeded",

			{ MaxMixedArgumentCount: 0 },
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 9]),
			),

			"UnknownMixedArgumentType",
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 1]),

				EncodeLongString("[1,"),
			),

			"MalformedJSON",
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 1]),

				EncodeUInt32BE(2),

				new Uint8Array([0xff, 0xfe]),
			),

			"InvalidUTF8Arguments",
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 2]),

				EncodeUInt32BE(0xffffffff),
			),

			"BufferTooLarge",
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 3]),

				EncodeUInt32BE(DefaultFrameLimit.MaxBufferCount + 1),

				EncodeLongString("{}"),
			),

			"BufferCountExceeded",
		);

		ExpectCode(
			Concat(
				EncodeHeader(3, 1),

				new Uint8Array([9]),

				EncodeShortString("$m"),

				new Uint8Array([1, 3]),

				EncodeUInt32BE(1),

				EncodeLongString("{}"),

				EncodeUInt32BE(10),

				new Uint8Array([1, 2]),
			),

			"TruncatedArguments",
		);

		ExpectCode(
			EncodeMixedRequest("$m", SampleMixedArgs, 3).subarray(0, 12),

			"TruncatedArguments",
		);
	});

	it("rejects reply defects", () => {
		ExpectCode(
			Concat(
				EncodeHeader(9, 1),

				EncodeUInt32BE(2),

				new Uint8Array([0xff, 0xfe]),
			),

			"InvalidUTF8Reply",
		);

		ExpectCode(
			Concat(EncodeHeader(9, 1), EncodeLongString("{bad")),

			"MalformedReplyJSON",
		);

		ExpectCode(
			Concat(EncodeHeader(11, 1), EncodeLongString("{bad")),

			"MalformedReplyJSON",
		);

		ExpectCode(EncodeHeader(8, 1), "TruncatedReply");

		ExpectCode(EncodeHeader(9, 1), "TruncatedReply");

		ExpectCode(EncodeHeader(10, 1), "TruncatedReply");

		ExpectCode(
			Concat(
				EncodeHeader(10, 1),

				EncodeUInt32BE(1),

				EncodeLongString("{}"),
			),

			"TruncatedReply",
		);

		ExpectCode(
			Concat(
				EncodeHeader(8, 1),

				EncodeLongString("abc"),

				new Uint8Array([1]),
			),

			"TrailingBytes",
		);

		ExpectCode(
			Concat(
				EncodeHeader(10, 1),

				EncodeUInt32BE(0),

				EncodeLongString("{}"),

				new Uint8Array([1]),
			),

			"TrailingBytes",
		);
	});

	it("rejects prototype-pollution keys at any nesting level", () => {
		for (const Key of ["__proto__", "constructor", "prototype"]) {
			const Direct = EncodeRequest(
				"$m",

				JSON.stringify([{ [Key]: { polluted: true } }]),
			);

			const Nested = EncodeRequest(
				"$m",

				JSON.stringify([{ nested: [{ [Key]: { polluted: true } }] }]),
			);

			ExpectCode(Direct, "ForbiddenJSONKey");

			ExpectCode(Nested, "ForbiddenJSONKey");

			expect(({} as Record<string, unknown>).polluted).toBeUndefined();

			ExpectAccept(
				ValidateExtHostFrame(Direct, { ForbiddenJSONKeys: [] }),
			);
		}

		const Reply = EncodeJSONReply(9, {
			safe: { ["__proto__"]: { polluted: true } },
		});

		ExpectCode(Reply, "ForbiddenJSONKey");

		ExpectAccept(ValidateExtHostFrame(Reply, { ForbiddenJSONKeys: [] }));
	});

	it("rejects excessive JSON nesting depth and accepts the boundary", () => {
		const Nest = (Depth: number): unknown => {
			let Value: unknown = 1;

			for (let Index = 0; Index < Depth; Index += 1) Value = [Value];

			return Value;
		};

		ExpectAccept(
			ValidateExtHostFrame(
				EncodeJSONRequest("$m", [
					Nest(DefaultFrameLimit.MaxJSONDepth - 1),
				]),
			),
		);

		ExpectCode(
			EncodeJSONRequest("$m", [Nest(DefaultFrameLimit.MaxJSONDepth)]),

			"JSONDepthExceeded",
		);

		ExpectCode(
			EncodeJSONRequest("$m", [Nest(3)]),

			"JSONDepthExceeded",

			{ MaxJSONDepth: 2 },
		);

		ExpectCode(
			EncodeJSONReply(9, Nest(DefaultFrameLimit.MaxJSONDepth + 1)),

			"JSONDepthExceeded",
		);
	});
});

describe("ValidateExtHostFrame limits", () => {
	it("resolves defaults and normalizes overrides", () => {
		expect(ResolveFrameLimit()).toEqual(DefaultFrameLimit);

		const Resolved = ResolveFrameLimit({
			MaxBufferCount: 1.9,
			MaxFrameBytes: -5,
			MaxJSONDepth: Number.NaN,
		});

		expect(Resolved.MaxFrameBytes).toBe(0);

		expect(Resolved.MaxJSONDepth).toBe(DefaultFrameLimit.MaxJSONDepth);

		expect(Resolved.MaxBufferCount).toBe(1);

		const Keys = ["__proto__"];

		const Limited = ResolveFrameLimit({ ForbiddenJSONKeys: Keys });

		Keys.push("mutated");

		expect(Limited.ForbiddenJSONKeys).toEqual(["__proto__"]);
	});
});

describe("ValidateExtHostFrame property and fuzz tests", () => {
	it("never throws on arbitrary random byte strings", () => {
		const Random = CreateRandom(0xc0ffee);

		const Quarantine = CreateFrameQuarantine({
			MaxRecordCount: 4,
			PreviewBytes: 16,
		});

		for (let Iteration = 0; Iteration < 1500; Iteration += 1) {
			const Length =
				Iteration % 10 === 0
					? RandomInteger(Random, 400)
					: RandomInteger(Random, 96);

			const Bytes = RandomBytes(Random, Length);

			let Result: ValidateExtHostFrameResult;

			expect(() => {
				Result = ValidateExtHostFrame(Bytes);
			}).not.toThrow();

			const Outcome = Result!;

			if (Outcome.Accept) {
				expect(Outcome.Diagnostics).toEqual([]);

				expect(Outcome.Frame.Body.Kind).toBeTypeOf("string");
			} else {
				for (const Diagnostic of Outcome.Diagnostics) {
					expect(Diagnostic.Body.Code).not.toBe("UnexpectedFailure");
				}
			}

			expect(() => {
				const Admitted = Quarantine.Admit(Bytes);

				if (Outcome.Accept) {
					expect(Admitted).toBeUndefined();
				} else {
					expect(Admitted?.Body.Disposition).toBe("Quarantine");
				}
			}).not.toThrow();
		}

		expect(Quarantine.Snapshot().Body.RecordCount).toBeLessThanOrEqual(4);
	});

	it("never throws on mutated valid frames and keeps diagnostics structured", () => {
		const Random = CreateRandom(0x5eed1234);

		for (let Iteration = 0; Iteration < 600; Iteration += 1) {
			const Source =
				ValidFrames[RandomInteger(Random, ValidFrames.length)]!.Bytes;

			const Mutation = RandomInteger(Random, 5);

			let Mutated: Uint8Array;

			if (Mutation === 0) {
				Mutated = Source.subarray(
					0,

					RandomInteger(Random, Source.length + 1),
				);
			} else if (Mutation === 1) {
				Mutated = Source.slice();

				Mutated[RandomInteger(Random, Mutated.length)] = RandomInteger(
					Random,

					256,
				);
			} else if (Mutation === 2) {
				const At = RandomInteger(Random, Source.length + 1);

				Mutated = Concat(
					Source.subarray(0, At),

					new Uint8Array([RandomInteger(Random, 256)]),

					Source.subarray(At),
				);
			} else if (Mutation === 3) {
				const At = RandomInteger(Random, Source.length);

				Mutated = Concat(
					Source.subarray(0, At),

					Source.subarray(At + 1),
				);
			} else {
				Mutated = Source.slice();

				const At = RandomInteger(
					Random,

					Math.max(1, Mutated.length - 3),
				);

				const Extremes = [0, 1, 0x7f, 0x80, 0xff];

				for (
					let Index = 0;
					Index < 4 && At + Index < Mutated.length;
					Index += 1
				) {
					Mutated[At + Index] =
						Extremes[RandomInteger(Random, Extremes.length)]!;
				}
			}

			let Result: ValidateExtHostFrameResult;

			expect(() => {
				Result = ValidateExtHostFrame(Mutated);
			}).not.toThrow();

			const Outcome = Result!;

			if (Outcome.Accept) {
				expect(Outcome.Diagnostics).toEqual([]);
			} else {
				expect(Outcome.Diagnostics.length).toBeGreaterThan(0);

				for (const Diagnostic of Outcome.Diagnostics) {
					expect(Diagnostic.Body.Code).not.toBe("UnexpectedFailure");

					expect(Diagnostic.Body.Severity).toBe("Error");

					expect(Number.isInteger(Diagnostic.Body.Offset)).toBe(true);

					expect(Diagnostic.Body.Offset).toBeGreaterThanOrEqual(0);

					expect(Diagnostic.Body.Message.length).toBeGreaterThan(0);
				}
			}
		}
	});

	it("round-trips randomly generated frames across all 12 message types", () => {
		const Random = CreateRandom(0x1234abcd);

		for (let Iteration = 0; Iteration < 60; Iteration += 1) {
			const Method = RandomMethod(Random);

			const RequestID = RandomInteger(Random, 0x100000000);

			const RPCID = RandomInteger(Random, 256);

			for (const Type of [1, 2] as const) {
				const Arguments = Array.from(
					{ length: RandomInteger(Random, 5) },

					() => RandomJSONValue(Random, 3),
				);

				const Frame = AsRequest(
					ExpectAccept(
						ValidateExtHostFrame(
							EncodeJSONRequest(
								Method,

								Arguments,

								Type,

								RequestID,

								RPCID,
							),
						),
					),
				);

				expect(Frame.Body.MessageType).toBe(Type);

				expect(Frame.Body.RequestID).toBe(RequestID);

				expect(Frame.Body.RPCID).toBe(RPCID);

				expect(Frame.Body.Method).toBe(Method);

				expect(Frame.Body.Arguments).toEqual(
					JSON.parse(JSON.stringify(Arguments)),
				);
			}

			for (const Type of [3, 4] as const) {
				const Mixed: MixedArgument[] = [];

				const Count = RandomInteger(Random, 5);

				for (let Index = 0; Index < Count; Index += 1) {
					const Kind = RandomInteger(Random, 4);

					if (Kind === 0) {
						Mixed.push({
							Type: 1,
							Value: RandomJSONValue(Random, 2),
						});
					} else if (Kind === 1) {
						Mixed.push({
							Type: 2,
							Value: RandomBytes(
								Random,

								RandomInteger(Random, 12),
							),
						});
					} else if (Kind === 2) {
						Mixed.push({
							Buffers: Array.from(
								{ length: RandomInteger(Random, 3) },

								() =>
									RandomBytes(
										Random,

										RandomInteger(Random, 8),
									),
							),
							Type: 3,
							Value: RandomJSONValue(Random, 2),
						});
					} else {
						Mixed.push({ Type: 4 });
					}
				}

				const Frame = AsRequest(
					ExpectAccept(
						ValidateExtHostFrame(
							EncodeMixedRequest(
								Method,

								Mixed,

								Type,

								RequestID,

								RPCID,
							),
						),
					),
				);

				expect(Frame.Body.MessageType).toBe(Type);

				expect(Frame.Body.RequestID).toBe(RequestID);

				expect(Frame.Body.RPCID).toBe(RPCID);

				expect(Frame.Body.Method).toBe(Method);

				expect(Frame.Body.Arguments.length).toBe(Mixed.length);

				for (let Index = 0; Index < Mixed.length; Index += 1) {
					const Expected = Mixed[Index]!;

					const Actual = Frame.Body.Arguments[Index];

					if (Expected.Type === 1 || Expected.Type === 3) {
						expect(Actual).toEqual(
							JSON.parse(JSON.stringify(Expected.Value)),
						);
					} else if (Expected.Type === 2) {
						expect(Actual).toBeInstanceOf(Uint8Array);

						expect(Array.from(Actual as Uint8Array)).toEqual(
							Array.from(Expected.Value),
						);
					} else {
						expect(Actual).toBeUndefined();
					}
				}
			}

			for (const Type of [5, 6, 7, 12] as const) {
				const Frame = ExpectAccept(
					ValidateExtHostFrame(EncodeEmptyReply(Type, RequestID)),
				);

				expect(Frame.Body.MessageType).toBe(Type);

				expect(Frame.Body.RequestID).toBe(RequestID);
			}

			const Buffer = RandomBytes(Random, RandomInteger(Random, 24));

			const BufferFrame = ExpectAccept(
				ValidateExtHostFrame(EncodeBufferReply(Buffer, RequestID)),
			);

			expect(BufferFrame.Body.Kind).toBe("ReplyOKVSBuffer");

			if (BufferFrame.Body.Kind !== "ReplyOKVSBuffer")
				throw new Error("kind");

			expect(Array.from(BufferFrame.Body.Value)).toEqual(
				Array.from(Buffer),
			);

			for (const Type of [9, 11] as const) {
				const Value = RandomJSONValue(Random, 3);

				const Frame = ExpectAccept(
					ValidateExtHostFrame(
						EncodeJSONReply(Type, Value, RequestID),
					),
				);

				expect(Frame.Body.Kind).toBe(
					Type === 9 ? "ReplyOKJSON" : "ReplyErrError",
				);

				if (
					Frame.Body.Kind !== "ReplyOKJSON" &&
					Frame.Body.Kind !== "ReplyErrError"
				) {
					throw new Error("kind");
				}

				expect(Frame.Body.Value).toEqual(
					JSON.parse(JSON.stringify(Value)),
				);
			}

			const ReplyValue = RandomJSONValue(Random, 2);

			const ReplyBuffers = Array.from(
				{ length: RandomInteger(Random, 4) },

				() => RandomBytes(Random, RandomInteger(Random, 10)),
			);

			const BuffersFrame = ExpectAccept(
				ValidateExtHostFrame(
					EncodeBufferListReply(ReplyValue, ReplyBuffers, RequestID),
				),
			);

			expect(BuffersFrame.Body.Kind).toBe("ReplyOKJSONWithBuffers");

			if (BuffersFrame.Body.Kind !== "ReplyOKJSONWithBuffers")
				throw new Error("kind");

			expect(BuffersFrame.Body.Value).toEqual(
				JSON.parse(JSON.stringify(ReplyValue)),
			);

			expect(
				BuffersFrame.Body.Buffers.map((Value) => Array.from(Value)),
			).toEqual(ReplyBuffers.map((Value) => Array.from(Value)));
		}
	});

	it("rejects a random strict prefix of a random valid frame", () => {
		const Random = CreateRandom(0xfeedface);

		for (let Iteration = 0; Iteration < 200; Iteration += 1) {
			const Source =
				ValidFrames[RandomInteger(Random, ValidFrames.length)]!.Bytes;

			const Prefix = RandomInteger(Random, Source.length);

			expect(
				ExpectReject(
					ValidateExtHostFrame(Source.subarray(0, Prefix)),
				)[0]!.Body.Code,
			).not.toBe("UnexpectedFailure");
		}
	});
});

describe("QuarantineExtHostFrame", () => {
	it("builds bounded, deterministic records and copies diagnostics", () => {
		const Bytes = new Uint8Array(100);

		for (let Index = 0; Index < Bytes.length; Index += 1) {
			Bytes[Index] = Index;
		}

		const Diagnostics: FrameDiagnostic[] = [
			CreateFrameDiagnostic(
				"MalformedJSON",

				12,

				"payload is not valid JSON",
			),
		];

		const First = QuarantineExtHostFrame(Bytes, Diagnostics, {
			FingerprintBytes: 8,
			PreviewBytes: 4,
		});

		expect(First.Body.Disposition).toBe("Quarantine");

		expect(First.Body.ByteLength).toBe(100);

		expect(First.Body.Preview).toBe("00 01 02 03");

		expect(First.Body.Fingerprint).toMatch(/^[0-9a-f]{8}$/);

		expect(First.Body.Diagnostics).toEqual(Diagnostics);

		Diagnostics[0]!.Body.Message = "mutated";

		expect(First.Body.Diagnostics[0]!.Body.Message).toBe(
			"payload is not valid JSON",
		);

		expect(
			QuarantineExtHostFrame(Bytes, First.Body.Diagnostics, {
				FingerprintBytes: 8,
				PreviewBytes: 4,
			}),
		).toEqual(First);

		const Hostile = QuarantineExtHostFrame(
			"not bytes",

			First.Body.Diagnostics,
		);

		expect(Hostile.Body.ByteLength).toBe(0);

		expect(Hostile.Body.Preview).toBe("");

		expect(Hostile.Body.Fingerprint).toMatch(/^[0-9a-f]{8}$/);
	});

	it("fingerprints a bounded prefix deterministically", () => {
		expect(FingerprintFrameBytes(new Uint8Array(0))).toBe("811c9dc5");

		const Prefix = new Uint8Array([1, 2, 3, 4]);

		const SamePrefix = new Uint8Array([1, 2, 3, 4, 5, 6]);

		const DifferentPrefix = new Uint8Array([1, 2, 9, 4, 5, 6]);

		expect(FingerprintFrameBytes(Prefix)).toBe(
			FingerprintFrameBytes(SamePrefix, 4),
		);

		expect(FingerprintFrameBytes(Prefix)).not.toBe(
			FingerprintFrameBytes(DifferentPrefix, 4),
		);

		expect(FingerprintFrameBytes(Prefix)).toMatch(/^[0-9a-f]{8}$/);
	});
});

describe("CreateFrameQuarantine", () => {
	it("accepts valid frames and bounds retained rejected records", () => {
		const Quarantine = CreateFrameQuarantine({
			MaxRecordCount: 2,
			MaxRetainedBytes: 100,
			PreviewBytes: 8,
		});

		expect(Quarantine.Admit(ValidFrames[0]!.Bytes)).toBeUndefined();

		const Malformed = (Seed: number): Uint8Array =>
			new Uint8Array([Seed, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

		const First = Quarantine.Admit(Malformed(1));

		const Second = Quarantine.Admit(Malformed(2));

		expect(First?.Body.Disposition).toBe("Quarantine");

		expect(Second?.Body.Disposition).toBe("Quarantine");

		let Snapshot = Quarantine.Snapshot();

		expect(Snapshot.Body.RecordCount).toBe(2);

		expect(Snapshot.Body.DroppedCount).toBe(0);

		expect(Snapshot.Body.RetainedBytes).toBe(16);

		expect(Snapshot.Body.Records[0]!.Body.ByteLength).toBe(11);

		expect(Snapshot.Body.Records[0]!.Body.Preview).toBe(
			"01 01 02 03 04 05 06 07",
		);

		Quarantine.Admit(Malformed(3));

		Snapshot = Quarantine.Snapshot();

		expect(Snapshot.Body.RecordCount).toBe(2);

		expect(Snapshot.Body.DroppedCount).toBe(1);

		expect(Snapshot.Body.Records[0]!.Body.Preview.startsWith("02 ")).toBe(
			true,
		);

		expect(Snapshot.Body.Records[1]!.Body.Preview.startsWith("03 ")).toBe(
			true,
		);

		expect(Snapshot.Body.RetainedBytes).toBe(16);

		expect(Quarantine.Snapshot().Body.Records[0]).not.toBe(
			Snapshot.Body.Records[0],
		);

		expect(
			Quarantine.Snapshot().Body.Records[0]!.Body.Diagnostics,
		).not.toBe(Snapshot.Body.Records[0]!.Body.Diagnostics);

		Quarantine.Clear();

		Snapshot = Quarantine.Snapshot();

		expect(Snapshot.Body.RecordCount).toBe(0);

		expect(Snapshot.Body.RetainedBytes).toBe(0);

		expect(Snapshot.Body.DroppedCount).toBe(0);
	});

	it("drops records that alone exceed MaxRetainedBytes", () => {
		const Quarantine = CreateFrameQuarantine({
			MaxRetainedBytes: 4,
			PreviewBytes: 8,
		});

		expect(
			Quarantine.Admit(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]))
				?.Body.Disposition,
		).toBe("Quarantine");

		const Snapshot = Quarantine.Snapshot();

		expect(Snapshot.Body.RecordCount).toBe(0);

		expect(Snapshot.Body.RetainedBytes).toBe(0);

		expect(Snapshot.Body.DroppedCount).toBe(1);
	});

	it("never throws on hostile input", () => {
		const Quarantine = CreateFrameQuarantine();

		for (const Input of [
			null,

			undefined,

			0,

			"frame",

			{},

			[],

			new ArrayBuffer(4),
		]) {
			expect(() => Quarantine.Admit(Input)).not.toThrow();

			expect(Quarantine.Admit(Input)?.Body.ByteLength).toBe(0);
		}

		expect(() => Quarantine.Snapshot()).not.toThrow();

		expect(() => Quarantine.Clear()).not.toThrow();
	});
});
