/**
 * # Cocoon/Test/MainThreadOwnership.test.ts: shared MainThread ownership policy, raw relay filter, and Relay forwarding.
 *
 * @module Test/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership` classifies the audited first batch as
 *   `StockRenderer`, provider invocations as `Mountain`, and deferred/request
 *   methods as `Split`.
 * - `ShouldRelayExtHostFrame` / `QueueExtHostReply` relay stock-owned raw frames
 *   (including CSS document symbols) and withhold Mountain-owned frames.
 * - `CreateRelay` returns resolved `undefined` without contacting Mountain for
 *   StockRenderer calls, while Mountain and Split calls still forward.
 */

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const { Relay, Submit } = vi.hoisted(() => ({
	Relay: vi.fn(async () => {}),

	Submit: vi.fn(async () => ({ ok: true })),
}));

vi.mock(
	"../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",

	() => ({ default: (...Arguments: unknown[]) => Relay(...Arguments) }),
);

vi.mock("../Source/Protocol/Relay/Function/Flow/Shared.js", () => ({
	default: () => ({ Submit }),
}));

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import {
	LookupMainThreadOwnership,
	MainThreadOwnershipCounts,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../Source/Protocol/Ownership/MainThreadOwnership.js";

import QueueExtHostReply from "../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

import State from "../Source/Protocol/Server/Value/State.js";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import CreateRelay from "../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import {
	DecorationProviderEntries,
	ResetRelayState,
} from "../Source/Protocol/Relay.js";

/** Builds one simple-JSON RPCProtocol request frame. */
function RequestFrame(
	Method: string,
	Arguments: unknown[] = [],
	Type: number = 1,
	RequestID: number = 1,
): Uint8Array {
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
}

function RelayedMethod(Parameter: Buffer): string {
	const Payload = JSON.parse(Parameter.toString("utf8"));

	const Bytes = Uint8Array.from(Payload.data);

	return new TextDecoder().decode(Bytes.subarray(7, 7 + (Bytes[6] ?? 0)));
}

const Flush = async (): Promise<void> => {
	await State.ReplyQueue;

	for (let Index = 0; Index < 8; Index++) await Promise.resolve();
};

const LanguageRegistrations = [
	"registerDocumentSymbolProvider",
	"registerStructuralDiffProvider",
	"registerCodeLensSupport",
	"registerDefinitionSupport",
	"registerDeclarationSupport",
	"registerImplementationSupport",
	"registerTypeDefinitionSupport",
	"registerHoverProvider",
	"registerEvaluatableExpressionProvider",
	"registerInlineValuesProvider",
	"registerDocumentHighlightProvider",
	"registerMultiDocumentHighlightProvider",
	"registerLinkedEditingRangeProvider",
	"registerReferenceSupport",
	"registerCodeActionSupport",
	"registerPasteEditProvider",
	"registerDocumentFormattingSupport",
	"registerRangeFormattingSupport",
	"registerOnTypeFormattingSupport",
	"registerNavigateTypeSupport",
	"registerRenameSupport",
	"registerNewSymbolNamesProvider",
	"registerDocumentSemanticTokensProvider",
	"registerDocumentRangeSemanticTokensProvider",
	"registerCompletionsProvider",
	"registerInlineCompletionsSupport",
	"registerSignatureHelpProvider",
	"registerInlayHintsProvider",
	"registerDocumentLinkProvider",
	"registerDocumentColorProvider",
	"registerFoldingRangeProvider",
	"registerSelectionRangeProvider",
	"registerCallHierarchyProvider",
	"registerTypeHierarchyProvider",
	"registerDocumentOnDropEditProvider",
];

const SavedEnvironment = new Map<string, string | undefined>();

const SetEnvironment = (Key: string, Value: string | undefined): void => {
	if (!SavedEnvironment.has(Key)) SavedEnvironment.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
};

beforeEach(() => {
	Relay.mockClear();

	Submit.mockClear();

	State.ReplyQueue = Promise.resolve();

	State.LastReplyError = "";

	ResetSuppressedExtHostHandles();
});

afterAll(() => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}
});

describe("MainThread ownership policy", () => {
	it("counts the audited first batch and classifies all 35 language registrations as StockRenderer", () => {
		expect(MainThreadOwnershipCounts.MethodCount).toBe(565);

		// 89 upstream MainThread shapes exist in facts; 86 declare methods and
		// therefore have generated rows (the other 3 are empty marker shapes).
		expect(MainThreadOwnershipCounts.ShapeCount).toBe(86);

		expect(MainThreadOwnershipCounts.Rows).toEqual({
			StockRenderer: 303,
			Mountain: 0,
			Split: 262,
		});

		expect(MainThreadOwnershipCounts.RawMethods).toEqual({
			StockRenderer: 287,
			Mountain: 0,
			Split: 255,
		});

		expect(
			MainThreadOwnershipCounts.Rows.StockRenderer +
				MainThreadOwnershipCounts.Rows.Mountain +
				MainThreadOwnershipCounts.Rows.Split,
		).toBe(MainThreadOwnershipCounts.MethodCount);

		expect(LanguageRegistrations).toHaveLength(35);

		for (const Name of [...LanguageRegistrations, "unregister"]) {
			for (const Surface of [
				undefined,
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
			]) {
				const Decision = LookupMainThreadOwnership(Surface, `$${Name}`);

				expect(Decision.Owner, `${Surface ?? "raw"} $${Name}`).toBe(
					"StockRenderer",
				);

				expect(ShouldRelayToRenderer(Decision)).toBe(true);

				expect(ShouldForwardToMountain(Decision)).toBe(false);
			}
		}

		// Both CSS and JS document-symbol registrations now stay on stock;
		// selector no longer participates in ownership lookup.
		expect(
			LookupMainThreadOwnership(
				undefined,
				"$registerDocumentSymbolProvider",
			).Owner,
		).toBe("StockRenderer");
	});

	it("classifies diagnostics and decoration methods as StockRenderer", () => {
		for (const Name of ["changeMany", "clear"]) {
			const Decision = LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadDiagnosticsShape",
				`$${Name}`,
			);

			expect(Decision.Owner).toBe("StockRenderer");

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(false);

			expect(LookupMainThreadOwnership(undefined, `$${Name}`).Owner).toBe(
				"StockRenderer",
			);
		}

		for (const Name of [
			"registerDecorationProvider",
			"unregisterDecorationProvider",
			"onDidChange",
		]) {
			const Decision = LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadDecorationsShape",
				`$${Name}`,
			);

			expect(Decision.Owner).toBe("StockRenderer");

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(false);

			expect(LookupMainThreadOwnership(undefined, `$${Name}`).Owner).toBe(
				"StockRenderer",
			);
		}
	});

	it("defaults non-upstream provider invocations to Split and non-MainThread surfaces to Mountain", () => {
		for (const Name of [
			"$provideHover",
			"$provideCompletionItems",
			"$prepareCallHierarchy",
		]) {
			const Decision = LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				Name,
			);

			// Not declared in upstream MainThread facts: conservative Split.
			expect(Decision.Owner).toBe("Split");

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(true);

			expect(LookupMainThreadOwnership(undefined, Name).Owner).toBe(
				"Split",
			);

			expect(
				ShouldRelayExtHostFrame(
					RequestFrame(Name, [1, {}, {}]),
				),
			).toBe(true);
		}

		// Non-MainThread surfaces always forward to Mountain.
		const NonMainThread = LookupMainThreadOwnership(
			"ExtHostRPC/ExtHostLanguageFeaturesShape",
			"$provideHover",
		);

		expect(NonMainThread.Owner).toBe("Mountain");

		expect(ShouldRelayToRenderer(NonMainThread)).toBe(false);

		expect(ShouldForwardToMountain(NonMainThread)).toBe(true);
	});

	it("keeps request/result wires explicitly Split", () => {
		const Cases: Array<[string, string]> = [
			["ExtHostRPC/MainThreadCommandsShape", "$executeCommand"],

			["ExtHostRPC/MainThreadTextEditorsShape", "$tryApplyEdits"],

			["ExtHostRPC/MainThreadOutputServiceShape", "$register"],

			["ExtHostRPC/MainThreadOutputServiceShape", "$update"],

			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$resolvePasteFileData",
			],
		];

		for (const [Surface, Method] of Cases) {
			const Decision = LookupMainThreadOwnership(Surface, Method);

			expect(Decision.Owner, `${Surface} ${Method}`).toBe("Split");

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(true);
		}

		// Inferred stock-owned synchronous void method.
		expect(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",
				"$setEntry",
			).Owner,
		).toBe("StockRenderer");

		// Unclassified MainThread methods default to Split, preserving both paths.
		expect(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",
				"$notARealMethod",
			).Owner,
		).toBe("Split");

		expect(LookupMainThreadOwnership(undefined, "$executeCommand").Owner).toBe(
			"Split",
		);
	});
});

describe("raw ext-host frame ownership filter", () => {
	it("relays every StockRenderer and Split frame byte-identically", async () => {
		const CssSymbols = RequestFrame(
			"$registerDocumentSymbolProvider",

			[10, ["css", "scss", "less"], "CSS"],

			1,

			10,
		);

		const JsSymbols = RequestFrame(
			"$registerDocumentSymbolProvider",

			[11, [{ language: "javascript" }], "JS"],

			1,

			11,
		);

		const Hover = RequestFrame(
			"$registerHoverProvider",

			[12, [{ language: "javascript" }], "Hover"],

			1,

			12,
		);

		const Unregister = RequestFrame("$unregister", [10], 1, 13);

		const ChangeMany = RequestFrame("$changeMany", ["css", []], 1, 14);

		const Clear = RequestFrame("$clear", ["css"], 1, 15);

		const DecorationRegister = RequestFrame(
			"$registerDecorationProvider",

			[16, "acme.decorations"],

			1,

			16,
		);

		const DecorationChange = RequestFrame("$onDidChange", [16, null], 1, 17);

		const DecorationUnregister = RequestFrame(
			"$unregisterDecorationProvider",

			[16],

			1,

			18,
		);

		const UnknownProvide = RequestFrame(
			"$provideHover",

			[12, {}, {}],

			1,

			19,
		);

		const SplitCommand = RequestFrame(
			"$executeCommand",

			["workbench.action.files.save"],

			1,

			20,
		);

		const SplitEmit = RequestFrame("$emitCodeLensEvent", [21], 1, 21);

		const Frames = [
			CssSymbols,
			JsSymbols,
			Hover,
			Unregister,
			ChangeMany,
			Clear,
			DecorationRegister,
			DecorationChange,
			DecorationUnregister,
			UnknownProvide,
			SplitCommand,
			SplitEmit,
		];

		for (const Frame of Frames) QueueExtHostReply(Frame);

		await Flush();

		const Methods = Relay.mock.calls.map(([Method, Parameter]) => {
			expect(Method).toBe("extensionHostMessage");

			return RelayedMethod(Parameter as Buffer);
		});

		expect(Methods).toEqual([
			"$registerDocumentSymbolProvider",

			"$registerDocumentSymbolProvider",

			"$registerHoverProvider",

			"$unregister",

			"$changeMany",

			"$clear",

			"$registerDecorationProvider",

			"$onDidChange",

			"$unregisterDecorationProvider",

			"$provideHover",

			"$executeCommand",

			"$emitCodeLensEvent",
		]);

		const RelayedBytes = Relay.mock.calls.map(([, Parameter]) =>
			Uint8Array.from(JSON.parse((Parameter as Buffer).toString("utf8")).data),
		);

		expect(RelayedBytes[0]).toEqual(CssSymbols);

		expect(RelayedBytes[1]).toEqual(JsSymbols);

		expect(RelayedBytes[2]).toEqual(Hover);

		expect(RelayedBytes[9]).toEqual(UnknownProvide);

		expect(RelayedBytes[10]).toEqual(SplitCommand);

		expect(RelayedBytes[11]).toEqual(SplitEmit);
	});

	it("quarantines malformed frames before the ownership filter and still drops handshake bytes", async () => {
		const Log = vi.spyOn(console, "error").mockImplementation(() => {});

		expect(ShouldRelayExtHostFrame(new Uint8Array([7, 1]))).toBe(true);

		expect(ShouldRelayExtHostFrame(new Uint8Array([3, 0, 0]))).toBe(true);

		expect(ShouldRelayExtHostFrame(new Uint8Array([1, 0]))).toBe(true);

		QueueExtHostReply(new Uint8Array([2]));

		QueueExtHostReply(new Uint8Array([1]));

		QueueExtHostReply(new Uint8Array([3, 0, 0]));

		QueueExtHostReply(new Uint8Array([1, 0]));

		await Flush();

		expect(Relay).not.toHaveBeenCalled();

		expect(Log).toHaveBeenCalledWith(
			"[cocoon] quarantined malformed ext-host frame:",

			expect.any(String),
		);

		Log.mockRestore();
	});

	it("clears suppressed Mountain handles on reset", () => {
		ResetSuppressedExtHostHandles();

		// A StockRenderer unregister for a handle never suppressed stays relayed.
		expect(
			ShouldRelayExtHostFrame(RequestFrame("$unregister", [99], 1, 30)),
		).toBe(true);
	});

	it("resets ownership state when the ext-host sink attaches and detaches", () => {
		const Sink = { OnData: () => {} } as any;

		AttachExtHost(Sink);

		expect(State.ExtHost).toBe(Sink);

		DetachExtHost(Sink);

		expect(State.ExtHost).toBeUndefined();
	});
});

describe("CreateRelay ownership forwarding", () => {
	it("returns resolved undefined without contacting Mountain for StockRenderer methods", async () => {
		const Hook = CreateRelay({ Timeout: 1000 });

		for (const [Surface, Method, Arguments] of [
			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$registerHoverProvider",
				[1, [{ language: "css" }], "Hover"],
			],

			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$registerDocumentSymbolProvider",
				[2, ["css", "scss", "less"], "CSS"],
			],

			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$unregister",
				[2],
			],

			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$emitCodeLensEvent",
				[1],
			],

			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$setLanguageConfiguration",
				[1, "css", {}],
			],

			["ExtHostRPC/MainThreadDiagnosticsShape", "$changeMany", ["css", []]],

			["ExtHostRPC/MainThreadDiagnosticsShape", "$clear", ["css"]],

			[
				"ExtHostRPC/MainThreadDecorationsShape",
				"$registerDecorationProvider",
				[3, "acme.decorations"],
			],

			[
				"ExtHostRPC/MainThreadDecorationsShape",
				"$onDidChange",
				[3, null],
			],

			[
				"ExtHostRPC/MainThreadDecorationsShape",
				"$unregisterDecorationProvider",
				[3],
			],
		] as Array<[string, string, any[]]>) {
			const Result = await Hook(Surface, Method, Arguments);

			expect(Result, `${Surface} ${Method}`).toBeUndefined();
		}

		expect(Submit).not.toHaveBeenCalled();
	});

	it("does not record stock-owned decoration handles for the Sky aggregate provider", async () => {
		ResetRelayState();

		const Hook = CreateRelay({ Timeout: 1000 });

		await expect(
			Hook(
				"ExtHostRPC/MainThreadDecorationsShape",
				"$registerDecorationProvider",
				[77, "acme.decorations"],
			),
		).resolves.toBeUndefined();

		expect(DecorationProviderEntries()).toEqual([]);

		expect(Submit).not.toHaveBeenCalled();
	});

	it("still forwards Mountain-owned, Split, and non-MainThread calls to Mountain", async () => {
		SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

		SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

		SetEnvironment("MOUNTAIN_TLS_CA", undefined);

		SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

		SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

		SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

		SetEnvironment("LandRoute", undefined);

		const Hook = CreateRelay({ Timeout: 1000 });

		const Cases: Array<[string, string, any[]]> = [
			[
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$provideHover",
				[1, { character: 1, line: 1 }],
			],

			[
				"ExtHostRPC/MainThreadCommandsShape",
				"$executeCommand",
				["cmd"],
			],

			["ExtHostRPC/MainThreadOutputServiceShape", "$register", ["Output"]],

			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",
				"$provideHover",
				[1],
			],
		];

		for (const [Surface, Method, Arguments] of Cases) {
			await expect(
				Hook(Surface, Method, Arguments),
				`${Surface} ${Method}`,
			).resolves.toEqual({ ok: true });
		}

		expect(Submit).toHaveBeenCalledTimes(Cases.length);

		// StockRenderer must never reach Submit even when Mountain is unreachable.
		Submit.mockClear();

		await expect(
			Hook(
				"ExtHostRPC/MainThreadLanguageFeaturesShape",
				"$registerCompletionsProvider",
				[9, [{ language: "css" }], [], false, "ext", "1"],
			),
		).resolves.toBeUndefined();

		expect(Submit).not.toHaveBeenCalled();
	});
});
