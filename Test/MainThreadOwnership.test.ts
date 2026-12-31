/**
 * # Cocoon/Test/MainThreadOwnership.test.ts: shared MainThread ownership policy, raw relay filter, and Relay forwarding.
 *
 * @module Test/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership` returns the explicit generated contract: all
 *   565 upstream rows are `StockRenderer`, Promise-returning rows carry
 *   `StockReply = AwaitRenderer` and `RequiresReplyRouting = true`, and unknown
 *   methods are explicit `Unclassified` decisions (never an implicit `Split`).
 * - `ShouldRelayExtHostFrame` / `QueueExtHostReply` relay stock-owned raw frames
 *   (including CSS document symbols) and withhold Mountain-owned frames.
 * - `CreateRelay` uses the shared reply route: non-AwaitRenderer StockRenderer
 *   rows return resolved `undefined` without contacting Mountain; AwaitRenderer
 *   rows use the renderer reply path with an attached ext-host sink and are
 *   refused with a typed `NoRendererSink` error when no renderer relay sink is
 *   attached (never forwarded to Mountain).
 */

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
} from "../Source/Protocol/Generated/MainThreadProtocol.js";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import {
	LookupMainThreadOwnership,
	MainThreadOwnershipCounts,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

import {
	DecorationProviderEntries,
	ResetRelayState,
} from "../Source/Protocol/Relay.js";

import CreateRelay from "../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import {
	ReplyRoutingSnapshot,
	ResolveReplyDisposition,
	ResolveReplyRoute,
	SetRendererRelayAvailable,
} from "../Source/Protocol/Reply.js";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import QueueExtHostReply, {
	EncodeExtHostMessagePayload,
} from "../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

import State from "../Source/Protocol/Server/Value/State.js";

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
	const Bytes = Uint8Array.from(JSON.parse(Parameter.toString("utf8")).data);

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
	it("counts the explicit contract and classifies all 35 language registrations as StockRenderer", () => {
		expect(MainThreadOwnershipCounts.MethodCount).toBe(565);

		// 89 upstream MainThread shapes exist in facts; 86 declare methods and
		// therefore have generated rows (the other 3 are empty marker shapes).
		expect(MainThreadOwnershipCounts.ShapeCount).toBe(86);

		expect(MainThreadOwnershipCounts.Rows).toEqual({
			Mountain: 0,
			Split: 0,
			StockRenderer: 565,
		});

		expect(MainThreadOwnershipCounts.RawMethods).toEqual({
			Mountain: 0,
			Split: 0,
			StockRenderer: 542,
		});

		expect(MainThreadOwnershipCounts.AwaitRendererRows).toBe(262);

		expect(MainThreadOwnershipCounts.ReplyRoutingRows).toBe(262);

		expect(MainThreadOwnershipCounts.RawMethodCount).toBe(542);

		expect(MainThreadOwnershipCounts.AmbiguousRawMethods).toBe(15);

		expect(MainThreadOwnershipCounts.RawRelayAndMountainForwardRows).toBe(
			0,
		);

		expect(
			MainThreadOwnershipCounts.RawRelayAndMountainForwardRawMethods,
		).toBe(0);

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

	it("marks non-upstream methods Unclassified and non-MainThread surfaces Mountain", () => {
		for (const Name of [
			"$provideHover",

			"$provideCompletionItems",

			"$prepareCallHierarchy",
		]) {
			const Decision = LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadLanguageFeaturesShape",

				Name,
			);

			// Not declared in upstream MainThread rows: explicit Unclassified,
			// stock-only raw relay with no Mountain forwarding (mutual exclusion).
			expect(Decision.Owner).toBe("Unclassified");

			expect(Decision.Classification).toBe("Unclassified");

			expect(Decision.RawRelay).toBe(true);

			expect(Decision.MountainForward).toBe(false);

			expect(Decision.SideEffect).toBe("StockOnly");

			expect(Decision.StockReply).toBe("None");

			expect(Decision.MountainReply).toBe("None");

			expect(Decision.RequiresReplyRouting).toBe(false);

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(false);

			expect(LookupMainThreadOwnership(undefined, Name).Owner).toBe(
				"Unclassified",
			);

			expect(
				ShouldRelayExtHostFrame(RequestFrame(Name, [1, {}, {}])),
			).toBe(true);
		}

		// Non-MainThread surfaces always forward to Mountain.
		const NonMainThread = LookupMainThreadOwnership(
			"ExtHostRPC/ExtHostLanguageFeaturesShape",

			"$provideHover",
		);

		expect(NonMainThread.Owner).toBe("Mountain");

		expect(NonMainThread.Classification).toBe("NonMainThreadSurface");

		expect(NonMainThread.SideEffect).toBe("MountainOnly");

		expect(ShouldRelayToRenderer(NonMainThread)).toBe(false);

		expect(ShouldForwardToMountain(NonMainThread)).toBe(true);
	});

	it("emits an explicit stock contract for request/result wires without Mountain forwarding", () => {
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

			expect(Decision.Owner, `${Surface} ${Method}`).toBe(
				"StockRenderer",
			);

			expect(Decision.Classification).toBe("Row");

			expect(Decision.RawRelay).toBe(true);

			expect(Decision.MountainForward).toBe(false);

			expect(Decision.StockReply).toBe("AwaitRenderer");

			expect(Decision.MountainReply).toBe("None");

			expect(Decision.RequiresReplyRouting).toBe(true);

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(false);
		}

		// Inferred stock-owned synchronous void method.
		expect(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",
			).Owner,
		).toBe("StockRenderer");

		expect(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",
			).RequiresReplyRouting,
		).toBe(false);

		expect(
			ShouldForwardToMountain(
				LookupMainThreadOwnership(
					"ExtHostRPC/MainThreadStatusBarShape",

					"$setEntry",
				),
			),
		).toBe(false);

		// Unclassified MainThread methods are explicit, never an implicit Split.
		expect(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$notARealMethod",
			).Owner,
		).toBe("Unclassified");

		const RawCommand = LookupMainThreadOwnership(
			undefined,

			"$executeCommand",
		);

		expect(RawCommand.Owner).toBe("StockRenderer");

		expect(RawCommand.Classification).toBe("RawMethodContract");

		expect(RawCommand.StockReply).toBe("AwaitRenderer");

		expect(RawCommand.RequiresReplyRouting).toBe(true);

		expect(ShouldRelayToRenderer(RawCommand)).toBe(true);

		expect(ShouldForwardToMountain(RawCommand)).toBe(false);
	});
});

describe("raw ext-host frame ownership filter", () => {
	it("encodes the extension-host message payload byte-identically to JSON.stringify", () => {
		for (const Bytes of [
			new Uint8Array([]),

			new Uint8Array([0, 9, 10, 99, 100, 199, 255]),

			Uint8Array.from({ length: 256 }, (_, Index) => Index),
		]) {
			expect(EncodeExtHostMessagePayload(Bytes).toString("utf8")).toBe(
				JSON.stringify({ data: Array.from(Bytes) }),
			);
		}
	});

	it("relays every stock-contract frame byte-identically", async () => {
		const CSSSymbols = RequestFrame(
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

		const DecorationChange = RequestFrame(
			"$onDidChange",

			[16, null],

			1,

			17,
		);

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
			CSSSymbols,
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
			Uint8Array.from(
				JSON.parse((Parameter as Buffer).toString("utf8")).data,
			),
		);

		expect(RelayedBytes[0]).toEqual(CSSSymbols);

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

			["ExtHostRPC/MainThreadLanguageFeaturesShape", "$unregister", [2]],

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

			[
				"ExtHostRPC/MainThreadDiagnosticsShape",

				"$changeMany",

				["css", []],
			],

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
			expect(
				await Hook(Surface, Method, Arguments),

				`${Surface} ${Method}`,
			).toBeUndefined();
		}

		expect(Submit).not.toHaveBeenCalled();
	});

	it("does not record stock-owned decoration handles for the Sky aggregate provider", async () => {
		ResetRelayState();

		await expect(
			CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadDecorationsShape",

				"$registerDecorationProvider",

				[77, "acme.decorations"],
			),
		).resolves.toBeUndefined();

		expect(DecorationProviderEntries()).toEqual([]);

		expect(Submit).not.toHaveBeenCalled();
	});

	it("reports stock short-circuits, no-renderer refusals, and Mountain forwards in the ownership counters", async () => {
		const Before = (ReplyRoutingSnapshot() as any).Ownership;

		const PreviousAvailable = (ReplyRoutingSnapshot() as any)
			.RendererRelayAvailable;

		const MountainRoute = {
			Deferred: false,

			MountainForward: true,

			MountainReply: "RelayResult",

			Owner: "Mountain",

			RawRelay: false,

			Reason: "test: explicit Mountain route for Relay transport",

			Register: false,

			StockReply: "None",
		} as const;

		try {
			SetRendererRelayAvailable(true);

			const Hook = CreateRelay({
				Timeout: 1000,
				Token: "session-secret",
			});

			await Hook(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",

				[1],
			);

			await Hook(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$disposeEntry",

				[1],
			);

			SetRendererRelayAvailable(false);

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					["cmd"],
				),
			).rejects.toMatchObject({
				code: "common.transport.unavailable",

				message:
					"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
			});

			await Hook(
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideHover",

				[1],

				MountainRoute,
			);

			const After = (ReplyRoutingSnapshot() as any).Ownership;

			expect(
				After.StockShortCircuitedCalls -
					Before.StockShortCircuitedCalls,
			).toBe(2);

			expect(
				After.NoRendererRefusals - Before.NoRendererRefusals,
			).toBe(1);

			expect(
				After.MountainForwardedCalls - Before.MountainForwardedCalls,
			).toBe(1);
		} finally {
			SetRendererRelayAvailable(PreviousAvailable);
		}
	});

	it("refuses stock AwaitRenderer rows without a renderer sink, forwards non-MainThread calls, and uses the renderer reply path with a sink", async () => {
		SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

		SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

		SetEnvironment("MOUNTAIN_TLS_CA", undefined);

		SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

		SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

		SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

		SetEnvironment("LandRoute", undefined);

		const Hook = CreateRelay({ Timeout: 1000 });

		// No ext-host sink is attached: stock-owned AwaitRenderer rows are
		// refused explicitly and never forwarded to Mountain's unconditional
		// stock-renderer refusal gate.
		for (const [Surface, Method, Arguments] of [
			["ExtHostRPC/MainThreadCommandsShape", "$executeCommand", ["cmd"]],

			[
				"ExtHostRPC/MainThreadOutputServiceShape",

				"$register",

				["Output"],
			],
		] as Array<[string, string, any[]]>) {
			await expect(
				Hook(Surface, Method, Arguments),

				`${Surface} ${Method}`,
			).rejects.toMatchObject({
				code: "common.transport.unavailable",

				message: `Cocoon:ReplyRouting:NoRendererSink:${Surface}/${Method}`,
			});
		}

		expect(Submit).not.toHaveBeenCalled();

		// Non-MainThread surfaces keep the Mountain Relay transport.
		await expect(
			Hook("ExtHostRPC/ExtHostLanguageFeaturesShape", "$provideHover", [1]),
		).resolves.toEqual({ ok: true });

		expect(Submit).toHaveBeenCalledTimes(1);

		// Unknown MainThread methods are explicit stock-only raw relay rows:
		// they never fall back to Mountain forwarding.
		await expect(
			Hook(
				"ExtHostRPC/MainThreadLanguageFeaturesShape",

				"$provideHover",

				[1, { character: 1, line: 1 }],
			),
		).resolves.toBeUndefined();

		expect(Submit).toHaveBeenCalledTimes(1);

		// With a renderer sink attached, explicit StockRenderer rows with
		// StockReply AwaitRenderer are settled by the renderer reply; Cocoon
		// does not forward them to Mountain.
		Submit.mockClear();

		const Sink = { OnData: () => {} } as any;

		AttachExtHost(Sink);

		for (const [Surface, Method, Arguments] of [
			["ExtHostRPC/MainThreadCommandsShape", "$executeCommand", ["cmd"]],

			[
				"ExtHostRPC/MainThreadOutputServiceShape",

				"$register",

				["Output"],
			],
		] as Array<[string, string, any[]]>) {
			await expect(
				Hook(Surface, Method, Arguments),

				`${Surface} ${Method}`,
			).resolves.toBeUndefined();
		}

		expect(Submit).not.toHaveBeenCalled();

		DetachExtHost(Sink);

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

const Here = path.dirname(fileURLToPath(import.meta.url));

const ReadSource = (...Parts: string[]): string =>
	fs.readFileSync(path.join(Here, "..", "Source", ...Parts), "utf8");

describe("generated ownership contract invariants", () => {
	it("keeps raw relay and Mountain forwarding mutually exclusive for every row and raw contract", () => {
		const Rows = Object.values(MainThreadMethodRows);

		const Contracts = Object.values(MainThreadRawMethodContracts);

		expect(Rows).toHaveLength(565);

		expect(Contracts).toHaveLength(542);

		const OverlapAllowed = (Owner: string, SideEffect: string): boolean =>
			Owner === "Split" && SideEffect === "NonOverlapping";

		for (const Row of Rows) {
			const Key = `${Row.Shape}/${Row.Method}`;

			expect(Row.RawRelay || Row.MountainForward, Key).toBe(true);

			if (Row.RawRelay && Row.MountainForward) {
				expect(OverlapAllowed(Row.Owner, Row.SideEffect), Key).toBe(
					true,
				);
			}

			expect(Row.RequiresReplyRouting, Key).toBe(
				Row.StockReply === "AwaitRenderer" ||
					Row.MountainReply === "RelayResult",
			);

			if (Row.StockReply === "AwaitRenderer") {
				expect(Row.RawRelay, Key).toBe(true);

				expect(Row.MountainForward, Key).toBe(false);

				expect(Row.MountainReply, Key).toBe("None");
			}

			if (Row.Owner === "Mountain") {
				expect(Row.RawRelay, Key).toBe(false);

				expect(Row.MountainForward, Key).toBe(true);

				expect(Row.StockReply, Key).toBe("None");

				expect(Row.MountainReply, Key).toBe("RelayResult");
			}

			expect(Row.Guard, Key).not.toBeNull();

			expect(Row.Origin, Key).toBe("ExtHost");

			expect(Row.ObjectKey.length, Key).toBeGreaterThan(0);

			expect(Row.ProviderIDOwner !== null, Key).toBe(
				Row.Register === true,
			);
		}

		for (const [Name, Contract] of Object.entries(
			MainThreadRawMethodContracts,
		)) {
			expect(Contract.RawRelay || Contract.MountainForward, Name).toBe(
				true,
			);

			if (Contract.RawRelay && Contract.MountainForward) {
				expect(
					OverlapAllowed(Contract.Owner, Contract.SideEffect),

					Name,
				).toBe(true);
			}

			expect(Contract.RequiresReplyRouting, Name).toBe(
				Contract.StockReply === "AwaitRenderer" ||
					Contract.MountainReply === "RelayResult",
			);

			expect(Contract.Guard, Name).not.toBeNull();

			expect(Contract.Shapes.length, Name).toBeGreaterThan(0);
		}
	});

	it("resolves reply routes only from the explicit generated contract", () => {
		const Resolve = ReadSource(
			"Protocol",

			"Reply",

			"Function",

			"ResolveSurfaceReplyRoute.ts",
		);

		expect(Resolve).not.toContain("Derive(");

		expect(Resolve).not.toContain('Row?.["ReturnVoid"]');

		expect(Resolve).not.toContain("DeferredShapes");

		expect(Resolve).not.toContain("MainThreadMethodRows");

		expect(Resolve).toContain("SurfaceDescriptorOwnership");

		const RegisterMain = ReadSource(
			"Protocol",

			"MainContext",

			"Function",

			"RegisterMainContext.ts",
		);

		expect(RegisterMain).not.toContain("DeferToRenderer");

		expect(RegisterMain).not.toContain("DeferredShapes");

		const Ownership = ReadSource(
			"Protocol",

			"Ownership",

			"SurfaceDescriptorOwnership.ts",
		);

		expect(Ownership).toContain("SurfaceDescriptorRows");

		expect(Ownership).toContain("lacks explicit contract fields");

		expect(Ownership).toContain("ResolveDescriptorReplyDisposition");

		const Frame = ReadSource(
			"Protocol",

			"Ownership",

			"ExtHostFrameOwnership.ts",
		);

		expect(Frame).not.toContain('Name.startsWith("register")');

		expect(Frame).toContain("IsUnregisterMethod");

		expect(Frame).toContain("Decision.Register");

		expect(Frame).toContain("TakeSuppressed");
	});
});

describe("reply disposition negative controls", () => {
	it("refuses every stock-owned AwaitRenderer row without a renderer sink and never forwards a MountainForward=false row", () => {
		const Previous = (ReplyRoutingSnapshot() as any).RendererRelayAvailable;

		try {
			SetRendererRelayAvailable(false);

			let Refused = 0;

			for (const Row of Object.values(MainThreadMethodRows)) {
				expect(Row.MountainForward, `${Row.Shape}/${Row.Method}`).toBe(
					false,
				);

				const Route = ResolveReplyRoute(
					`ExtHostRPC/${Row.Shape}`,
					Row.Method,
				);

				const Disposition = ResolveReplyDisposition(Route);

				if (Row.StockReply === "AwaitRenderer") {
					expect(Disposition, `${Row.Shape}/${Row.Method}`).toBe(
						"RefuseNoRenderer",
					);

					Refused += 1;
				} else {
					expect(Disposition, `${Row.Shape}/${Row.Method}`).toBe(
						"Answer",
					);
				}
			}

			expect(Refused).toBe(MainThreadOwnershipCounts.AwaitRendererRows);

			SetRendererRelayAvailable(true);

			for (const Row of Object.values(MainThreadMethodRows)) {
				const Route = ResolveReplyRoute(
					`ExtHostRPC/${Row.Shape}`,
					Row.Method,
				);

				expect(
					ResolveReplyDisposition(Route),
					`${Row.Shape}/${Row.Method}`,
				).toBe("Answer");
			}
		} finally {
			SetRendererRelayAvailable(Previous);
		}
	});
});

