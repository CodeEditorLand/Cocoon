/**
 * # Cocoon/Test/ExtHostFrameOwnership.test.ts: generalized per-handle unregister suppression from the generated contract.
 *
 * @module Test/ExtHostFrameOwnership
 *
 * ## Contract
 *
 * - A withheld generated `Register=true` row (any method name, not only
 *   `register*`) records its numeric handle under its shape; the matching
 *   `$unregister` or `$unregister*` frame is withheld once even when that
 *   unregister row itself is `StockRenderer` raw relay.
 * - Handles are keyed per shape, so another shape's unregister is untouched;
 *   a shape-less registration is tracked under the wildcard shape and consumed
 *   by a shape-aware unregister.
 * - Stock-owned registrations never suppress their unregister.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
	ShouldRelayValidatedExtHostFrame,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import { RegisterExtHostShape } from "../Source/Protocol/Reply.js";

import ValidateExtHostFrame from "../Source/Protocol/Validation/ValidateExtHostFrame.js";

const { Rows, RawContracts } = vi.hoisted(() => {
	const Make = (
		Shape: string,

		Method: string,

		Overrides: Record<string, unknown> = {},
	): Record<string, unknown> => ({
		Event: false,

		EventForwarding: "None",

		Guard: null,

		Method,

		MountainForward: false,

		MountainReply: "None",

		ObjectKey: "synthetic",

		Origin: "ExtHost",

		Owner: "StockRenderer",

		Parameters: [],

		Payload: { Kind: "Positional" },

		ProviderIDOwner: null,

		RawRelay: true,

		Reason: "synthetic ownership row",

		Refresh: null,

		Register: false,

		RequiresReplyRouting: false,

		ReturnType: "void",

		ReturnVoid: true,

		Shape,

		SideEffect: "StockOnly",

		StockReply: "None",

		TypeNames: [],

		Wire: Method.startsWith("$") ? Method.slice(1) : Method,

		...Overrides,
	});

	const WithheldRegistration = {
		MountainForward: true,

		MountainReply: "RelayResult",

		Owner: "Mountain",

		RawRelay: false,

		Register: true,

		RequiresReplyRouting: true,

		SideEffect: "MountainOnly",
	};

	const Raw = (
		Shapes: readonly string[],

		Overrides: Record<string, unknown> = {},
	): Record<string, unknown> => ({
		Ambiguous: false,

		EventForwarding: "None",

		Guard: null,

		MountainForward: false,

		MountainReply: "None",

		Origin: "ExtHost",

		Owner: "StockRenderer",

		RawRelay: true,

		Reason: "synthetic raw method contract",

		RequiresReplyRouting: false,

		Shapes,

		SideEffect: "StockOnly",

		StockReply: "None",

		...Overrides,
	});

	const Rows = {
		"MainThreadOtherShape/$unregister": Make(
			"MainThreadOtherShape",

			"$unregister",
		),

		"MainThreadSyntheticShape/$addThing": Make(
			"MainThreadSyntheticShape",

			"$addThing",

			WithheldRegistration,
		),

		"MainThreadSyntheticShape/$createThing": Make(
			"MainThreadSyntheticShape",

			"$createThing",

			WithheldRegistration,
		),

		"MainThreadSyntheticShape/$registerStockThing": Make(
			"MainThreadSyntheticShape",

			"$registerStockThing",

			{ Register: true },
		),

		"MainThreadSyntheticShape/$registerWidget": Make(
			"MainThreadSyntheticShape",

			"$registerWidget",

			WithheldRegistration,
		),

		"MainThreadSyntheticShape/$unregister": Make(
			"MainThreadSyntheticShape",

			"$unregister",
		),

		"MainThreadSyntheticShape/$unregisterThing": Make(
			"MainThreadSyntheticShape",

			"$unregisterThing",
		),
	};

	const RawContracts = {
		addThing: Raw(["MainThreadSyntheticShape"], {
			MountainForward: true,

			MountainReply: "RelayResult",

			Owner: "Mountain",

			RawRelay: false,

			RequiresReplyRouting: true,

			SideEffect: "MountainOnly",
		}),

		createThing: Raw(["MainThreadSyntheticShape"], {
			MountainForward: true,

			MountainReply: "RelayResult",

			Owner: "Mountain",

			RawRelay: false,

			RequiresReplyRouting: true,

			SideEffect: "MountainOnly",
		}),

		registerStockThing: Raw(["MainThreadSyntheticShape"]),

		registerWidget: Raw(["MainThreadSyntheticShape"], {
			MountainForward: true,

			MountainReply: "RelayResult",

			Owner: "Mountain",

			RawRelay: false,

			RequiresReplyRouting: true,

			SideEffect: "MountainOnly",
		}),

		unregister: Raw(["MainThreadSyntheticShape", "MainThreadOtherShape"]),

		unregisterThing: Raw(["MainThreadSyntheticShape"]),
	};

	return { RawContracts, Rows };
});

vi.mock("../Source/Protocol/Generated/MainThreadProtocol.js", () => ({
	MainThreadMethodRows: Rows,

	MainThreadRawMethodContracts: RawContracts,
}));

/** Builds one simple-JSON RPCProtocol request frame with a chosen rpcId. */
function RequestFrame(
	Method: string,

	Arguments: unknown[],

	RPCID: number,

	RequestID: number,
): Uint8Array {

	const MethodBytes = new TextEncoder().encode(Method);

	const ArgsBytes = new TextEncoder().encode(JSON.stringify(Arguments));

	const ArgsOffset = 7 + MethodBytes.length;

	const Frame = new Uint8Array(ArgsOffset + 4 + ArgsBytes.length);

	Frame[0] = 1;

	Frame[4] = RequestID & 0xff;

	Frame[5] = RPCID;

	Frame[6] = MethodBytes.length;

	Frame.set(MethodBytes, 7);

	new DataView(Frame.buffer).setUint32(ArgsOffset, ArgsBytes.length, false);

	Frame.set(ArgsBytes, ArgsOffset + 4);

	return Frame;
}

const Shapes = {

	MainThreadOtherShape: { nid: 202 },

	MainThreadSyntheticShape: { nid: 201 },
};

beforeEach(() => {
	ResetSuppressedExtHostHandles();

	RegisterExtHostShape(Shapes);
});

describe("generalized per-handle unregister suppression", () => {
	it("suppresses a withheld registration handle per shape and consumes it once", () => {
		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$registerWidget", [5], 201, 10),
			),
		).toBe(false);

		// Another shape's unregister with the same numeric handle is untouched.
		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [5], 202, 11)),
		).toBe(true);

		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [5], 201, 12)),
		).toBe(false);

		// The suppressed handle is consumed by the first matching unregister.
		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [5], 201, 13)),
		).toBe(true);
	});

	it("uses the generated Register flag for non-register names and any unregister* method", () => {
		expect(
			ShouldRelayExtHostFrame(RequestFrame("$createThing", [9], 201, 20)),
		).toBe(false);

		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$unregisterThing", [9], 201, 21),
			),
		).toBe(false);

		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$unregisterThing", [9], 201, 22),
			),
		).toBe(true);

		expect(
			ShouldRelayExtHostFrame(RequestFrame("$addThing", [11], 201, 23)),
		).toBe(false);

		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [11], 201, 24)),
		).toBe(false);
	});

	it("never suppresses a stock-owned registration handle", () => {
		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$registerStockThing", [13], 201, 30),
			),
		).toBe(true);

		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [13], 201, 31)),
		).toBe(true);
	});

	it("tracks a shape-less withheld registration under the wildcard shape", () => {
		RegisterExtHostShape({});

		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$registerWidget", [7], 255, 40),
			),
		).toBe(false);

		RegisterExtHostShape(Shapes);

		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [7], 201, 41)),
		).toBe(false);
	});

	it("withholds cancel frames for requests withheld from the stock renderer", () => {
		const CancelFrame = (RequestID: number): Uint8Array => {
			const Frame = new Uint8Array(5);

			Frame[0] = 6;

			new DataView(Frame.buffer).setUint32(1, RequestID, false);

			return Frame;
		};

		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$registerWidget", [5], 201, 50),
			),
		).toBe(false);

		expect(ShouldRelayExtHostFrame(CancelFrame(50))).toBe(false);

		// The withheld cancel is consumed once; an unknown cancel forwards.
		expect(ShouldRelayExtHostFrame(CancelFrame(50))).toBe(true);

		expect(
			ShouldRelayExtHostFrame(
				RequestFrame("$registerStockThing", [13], 201, 51),
			),
		).toBe(true);

		expect(ShouldRelayExtHostFrame(CancelFrame(51))).toBe(true);
	});

	it("decides the same ownership route from an already validated frame", () => {
		const Withheld = RequestFrame("$registerWidget", [5], 201, 60);

		const Stock = RequestFrame("$registerStockThing", [13], 201, 61);

		expect(
			ShouldRelayValidatedExtHostFrame(ValidateExtHostFrame(Withheld)),
		).toBe(false);

		expect(
			ShouldRelayValidatedExtHostFrame(ValidateExtHostFrame(Stock)),
		).toBe(true);
	});
});
