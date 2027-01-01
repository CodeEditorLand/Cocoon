/**
 * # Cocoon/Test/MainContext.test.ts: MainContext boundary gate.
 *
 * @module Test/MainContext
 *
 * ## Contract
 *
 * - `generated table is internally consistent`: reads the derived
 *   `Source/Protocol/MainContext/Inventory.ts` projection of the sole
 *   `Source/Protocol/Generated/MainThreadProtocol.ts` tables
 *   (`MainThreadShapeRows` shapes sorted by `Shape`, `MainThreadMethodRows`
 *   methods and `MainThreadProtocolDigest`); every shape row has
 *   `Surface = ExtHostRPC/<Shape>`, `Methods` equal to the declared method rows
 *   of that shape, `State: "ProductTile"`, `Corroborated`/`Product` true and
 *   `Relay`/`Upstream` counts matching its method rows; every method row is
 *   `Kind: "Relay"` (`Upstream` is reserved) with
 *   `Evidence = Rest:extHost.protocol:<Surface>/$<method>`; `RELAY_COUNT`/
 *   `UPSTREAM_COUNT` match the rows; `DIGEST` equals SHA-256 over canonical
 *   method rows `Surface\tMethod\tKind\tEvidence\n` and equals the generated
 *   `MainThreadProtocolDigest`; `Find_Shape`/`Find_Method` resolve declared
 *   rows and `undefined` otherwise.
 * - `classifies every MainContext identifier and method`: every derived
 *   identifier and `$` method; `Classify` returns `Native` for the
 *   `NativeHandlers` keys,
 *   the generated row kind (`Relay`/`Upstream`) with the generated `Evidence`
 *   and a non-empty `Cocoon:MainContext:<Kind>:` reason otherwise, and
 *   `Discard` with `Cocoon:MainContext:Unknown:` for an undeclared method;
 *   classification counts are derived from the generated rows and the
 *   `NativeHandlers` table.
 * - `native handlers are declared protocol methods`: every `NativeHandlers` key
 *   parses as `ExtHostRPC/<Shape>/$method`, the shape is declared and the
 *   method is in the generated method table (no invented names).
 * - `RegisterMainContext records native and relay calls`: registers every
 *   derived identifier against a fake RPC and invokes every derived method;
 *   every call is counted in the ledger with derived native/relay/upstream
 *   totals and `Discard` 0, non-native calls record their reason (stock-owned
 *   `AwaitRenderer` rows without a renderer relay sink reject with a typed
 *   `NoRendererSink` error and record that reason), native replies match, and
 *   an undeclared method answers `undefined` with its `Discard` reason.
 * - `Relay hook receives relay calls`: with a `Relay` hook, a `Relay` method
 *   forwards `(Surface, Method, Arguments)` to the hook and returns its value.
 * - `Relay hook failure records a reason and propagates`: a rejected `Relay`
 *   hook records `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>`
 *   in the `Ledger` and rethrows the error (no silent success).
 * - `Relay hook method-not-found rejection records passthrough and resolves
 *   undefined`: a Mountain `-32601`/`Unimplemented`/`Method ... not found`
 *   rejection records
 *   `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
 *   resolves `undefined` instead of throwing (sync and async hooks).
 * - `Drive calls only declared ExtHostContext methods`: the five declared
 *   `Drive` calls and the snapshot-delta call exist in the generated
 *   `ReverseProtocolShapes` `ExtHost*Shape` method rows.
 * - `MUST` fail with a clear message when the generated inventory is
 *   inconsistent; no silent skip.
 *
 * ## Limits
 *
 * - Static/unit: reads the generated module through the derived inventory; it
 *   does not verify the compiled `MainContext` object from the Rest output and
 *   reads no Water ledger.
 */

import crypto from "node:crypto";

import { describe, expect, it } from "vitest";

import { DeltaCalls, DriveCalls } from "../Source/Protocol/Drive.js";

import {
	MainThreadMethodRows,
	MainThreadProtocolDigest,
	MainThreadShapeRows,
} from "../Source/Protocol/Generated/MainThreadProtocol.js";

import { ReverseProtocolShapes } from "../Source/Protocol/Generated/ReverseProtocol.js";

import {
	Classify,
	Generated,
	NativeHandlers,
	NewLedger,
	ReasonRules,
	RegisterMainContext,
	ShapeOf,
	Snapshot,
	SurfaceOf,
} from "../Source/Protocol/MainContext.js";

import {
	DIGEST,
	Find_Method,
	Find_Shape,
	MAIN_CONTEXT_COUNT,
	MAIN_CONTEXT_METHODS,
	MAIN_CONTEXT_ROWS,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../Source/Protocol/MainContext/Inventory.js";

const ShapeRows = MAIN_CONTEXT_ROWS as readonly any[];

const MethodRows = MAIN_CONTEXT_METHODS as readonly any[];

const Identifiers: string[] = MAIN_CONTEXT_ROWS.map((Row) => Row.Body.Shape);

function Methods(Shape: string): string[] {
	return (MAIN_CONTEXT_ROWS.find((Row) => Row.Body.Shape === Shape)?.Body.Methods ??
		[]) as string[];
}

describe("MainContext boundary", () => {
	it("generated table is internally consistent", () => {
		expect(MAIN_CONTEXT_COUNT).toBe(ShapeRows.length);

		expect(METHOD_COUNT).toBe(MethodRows.length);

		expect(RELAY_COUNT).toBe(
			MethodRows.filter((Row) => Row.Body.Kind === "Relay").length,
		);

		expect(UPSTREAM_COUNT).toBe(
			MethodRows.filter((Row) => Row.Body.Kind === "Upstream").length,
		);

		expect(MAIN_CONTEXT_COUNT).toBe(
			Object.keys(MainThreadShapeRows).length,
		);

		expect(METHOD_COUNT).toBe(Object.keys(MainThreadMethodRows).length);

		expect(RELAY_COUNT).toBe(
			MethodRows.filter((Row) => Row.Body.Kind === "Relay").length,
		);

		expect(UPSTREAM_COUNT).toBe(
			MethodRows.filter((Row) => Row.Body.Kind === "Upstream").length,
		);

		expect(RELAY_COUNT + UPSTREAM_COUNT).toBe(METHOD_COUNT);

		const Shapes = ShapeRows.map((Row) => Row.Body.Shape);

		expect(Shapes).toEqual([...Shapes].sort());

		expect(new Set(Shapes).size).toBe(Shapes.length);

		expect(Shapes).toEqual([...Identifiers].sort());

		const MethodCounts: Record<
			string,
			{ Relay: number; Upstream: number }
		> = {};

		const Keys = new Set<string>();

		let Previous = "";

		for (const Row of MethodRows) {
			expect(Row.Body.Kind).toBe("Relay");

			expect(Row.Body.Evidence.length).toBeGreaterThan(0);

			expect(Row.Body.Surface).toBe(SurfaceOf(Row.Body.Shape));

			expect(Identifiers).toContain(Row.Body.Shape);

			expect(Methods(Row.Body.Shape)).toContain(Row.Body.Method);

			const Key = `${Row.Body.Surface}/${Row.Body.Method}`;

			expect(Keys.has(Key), Key).toBe(false);

			Keys.add(Key);

			expect(Key >= Previous, Key).toBe(true);

			Previous = Key;

			expect(Row.Body.Evidence).toBe(`Rest:extHost.protocol:${Key}`);

			(MethodCounts[Row.Body.Surface] ??= {
				Relay: 0,

				Upstream: 0,
			})[Row.Body.Kind as "Relay" | "Upstream"] += 1;
		}

		for (const Row of ShapeRows) {
			expect(Row.Body.Surface).toBe(SurfaceOf(Row.Body.Shape));

			expect(Row.Body.Methods).toEqual([...Methods(Row.Body.Shape)].sort());

			expect(Row.Body.State).toBe("ProductTile");

			expect(Row.Body.Corroborated).toBe(true);

			expect(Row.Body.Product).toBe(true);

			expect(MainThreadShapeRows[Row.Body.Shape]).toMatchObject({
				Corroborated: Row.Body.Corroborated,

				Product: Row.Body.Product,

				Shape: Row.Body.Shape,

				State: Row.Body.State,

				Surface: Row.Body.Surface,
			});

			const Count = MethodCounts[Row.Body.Surface] ?? {
				Relay: 0,

				Upstream: 0,
			};

			expect(Row.Body.Relay).toBe(Count.Relay);

			expect(Row.Body.Upstream).toBe(Count.Upstream);

			expect(Row.Body.Relay + Row.Body.Upstream).toBe(Row.Body.Methods.length);

			expect(Find_Shape(Row.Body.Surface)).toEqual(Row);
		}

		expect(Find_Shape("ExtHostRPC/MainThreadMissingShape")).toBeUndefined();

		expect(
			Find_Method("ExtHostRPC/MainThreadMissingShape", "$x"),
		).toBeUndefined();

		for (const Row of MethodRows.slice(0, 20)) {
			expect(Find_Method(Row.Body.Surface, Row.Body.Method)).toEqual(Row);
		}

		const Canonical = MethodRows.map(
			(Row) =>
				`${Row.Body.Surface}\t${Row.Body.Method}\t${Row.Body.Kind}\t${Row.Body.Evidence}\n`,
		).join("");

		expect(
			crypto.createHash("sha256").update(Canonical).digest("hex"),
		).toBe(DIGEST);

		expect(MainThreadProtocolDigest).toBe(DIGEST);

		expect(Generated).toEqual({
			Digest: DIGEST,

			Methods: METHOD_COUNT,

			Relay: RELAY_COUNT,

			Shapes: MAIN_CONTEXT_COUNT,

			Upstream: UPSTREAM_COUNT,
		});
	});

	it("classifies every MainContext identifier and method", () => {
		expect(Identifiers).toHaveLength(MAIN_CONTEXT_COUNT);

		let Total = 0;

		const Kinds: Record<
			"Discard" | "Native" | "Relay" | "Upstream",
			number
		> = {
			Discard: 0,

			Native: 0,

			Relay: 0,

			Upstream: 0,
		};

		const Reasons = new Set<string>();

		for (const Shape of Identifiers) {
			for (const Method of Methods(Shape)) {
				const Row = Classify(Shape, Method);

				expect(Row.Surface).toBe(SurfaceOf(Shape));

				expect(Row.Method).toBe(Method);

				expect(Row.Evidence.length).toBeGreaterThan(0);

				Total += 1;

				Kinds[
					Row.Kind as "Discard" | "Native" | "Relay" | "Upstream"
				] += 1;

				const Key = `${Row.Surface}/${Method}`;

				if (Row.Kind === "Native") {
					expect(Row.Reason).toBe("");

					expect(Row.Evidence).toBe(`NativeHandlers:${Key}`);

					expect(Object.hasOwn(NativeHandlers, Key)).toBe(true);
				} else {
					const GeneratedRow = Find_Method(Row.Surface, Method);

					expect(GeneratedRow, Key).toBeDefined();

					expect(Row.Kind).toBe(GeneratedRow!.Body.Kind);

					expect(Row.Evidence).toBe(GeneratedRow!.Body.Evidence);

					expect(Row.Reason).toBe(
						`${ReasonRules[Row.Kind as "Relay" | "Upstream"]}${Key}`,
					);

					expect(Reasons.has(Row.Reason), Row.Reason).toBe(false);

					Reasons.add(Row.Reason);
				}
			}
		}

		expect(Total).toBe(METHOD_COUNT);

		expect(Kinds["Native"]).toBe(Object.keys(NativeHandlers).length);

		let NativeRelay = 0;

		let NativeUpstream = 0;

		for (const Key of Object.keys(NativeHandlers)) {
			const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

			if (
				Find_Method(
					`ExtHostRPC/${Match[1]}`,

					Match[2]!,
				)!.Body.Kind === "Relay"
			)
				NativeRelay += 1;
			else NativeUpstream += 1;
		}

		expect(Kinds["Relay"]).toBe(RELAY_COUNT - NativeRelay);

		expect(Kinds["Upstream"]).toBe(UPSTREAM_COUNT - NativeUpstream);

		expect(Kinds["Discard"]).toBe(0);

		expect(
			Kinds["Native"] +
				Kinds["Relay"] +
				Kinds["Upstream"] +
				Kinds["Discard"],
		).toBe(Total);

		expect(Reasons.size).toBe(Total - Object.keys(NativeHandlers).length);

		const Unknown = Classify(
			"MainThreadThemingShape",

			"$notDeclaredForGate",
		);

		expect(Unknown.Kind).toBe("Discard");

		expect(Unknown.Reason).toBe(
			"Cocoon:MainContext:Unknown:ExtHostRPC/MainThreadThemingShape/$notDeclaredForGate",
		);
	});

	it("native handlers are declared protocol methods", () => {
		const Keys = Object.keys(NativeHandlers);

		expect(Keys.length).toBeGreaterThan(0);

		for (const Key of Keys) {
			const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key);

			expect(Match, Key).not.toBeNull();

			const Shape = Match![1]!;

			const Method = Match![2]!;

			expect(Identifiers).toContain(Shape);

			expect(Methods(Shape)).toContain(Method);

			expect(
				Find_Method(`ExtHostRPC/${Shape}`, Method),

				Key,
			).toBeDefined();

			expect(Classify(Shape, Method).Kind).toBe("Native");
		}
	});

	it("ShapeOf normalizes runtime keys to generated shapes", () => {
		expect(ShapeOf("MainThreadCommands")).toBe("MainThreadCommandsShape");

		expect(ShapeOf("MainThreadChatAgents2")).toBe(
			"MainThreadChatAgentsShape2",
		);

		expect(ShapeOf("MainThreadDialogs")).toBe("MainThreadDiaglogsShape");

		expect(ShapeOf("MainThreadCommandsShape")).toBe(
			"MainThreadCommandsShape",
		);

		expect(SurfaceOf("MainThreadCommands")).toBe(
			"ExtHostRPC/MainThreadCommandsShape",
		);

		expect(Classify("MainThreadCommands", "$getCommands")).toMatchObject({
			Kind: "Native",

			Surface: "ExtHostRPC/MainThreadCommandsShape",
		});

		expect(
			Classify("MainThreadChatAgents2", "$registerAgent"),
		).toMatchObject({
			Kind: "Relay",

			Surface: "ExtHostRPC/MainThreadChatAgentsShape2",
		});

		expect(Classify("MainThreadDialogs", "$showOpenDialog")).toMatchObject({
			Kind: "Relay",

			Surface: "ExtHostRPC/MainThreadDiaglogsShape",
		});
	});

	it("RegisterMainContext records native and relay calls", async () => {
		const Registered = new Map<string, any>();

		const RPC = {
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		};

		const MainContext: Record<string, string> = {};

		for (const Shape of Identifiers) {
			MainContext[Shape] = Shape;
		}

		const Ledger = RegisterMainContext(RPC, MainContext, NewLedger());

		expect(Registered.size).toBe(MAIN_CONTEXT_COUNT);

		let Calls = 0;

		let Refusals = 0;

		const NativeKeys = new Set(Object.keys(NativeHandlers));

		const ExpectedRefusals = Object.values(MainThreadMethodRows).filter(
			(Row) =>
				Row.StockReply === "AwaitRenderer" &&
				!NativeKeys.has(
					`ExtHostRPC/${Row.Shape}/${Row.Method}`,
				),
		).length;

		for (const Shape of Identifiers) {
			const Handler = Registered.get(Shape);

			expect(Handler, Shape).toBeDefined();

			expect(Handler.then).toBeUndefined();

			for (const Method of Methods(Shape)) {
				const Result = Handler[Method]();

				if (Result && typeof Result.then === "function") {
					try {
						await Result;
					} catch (Failure: any) {
						if (
							Failure?.code ===
								"common.transport.unavailable" &&
							typeof Failure?.message === "string" &&
							Failure.message.startsWith(
								"Cocoon:ReplyRouting:NoRendererSink:",
							)
						) {
							Refusals += 1;
						} else {
							throw Failure;
						}
					}
				}

				Calls += 1;
			}
		}

		expect(Calls).toBe(METHOD_COUNT);

		expect(Refusals).toBe(ExpectedRefusals);

		expect(Ledger.Native).toBe(Object.keys(NativeHandlers).length);

		expect(Ledger.Relay).toBe(
			RELAY_COUNT -
				Object.keys(NativeHandlers).filter((Key) => {
					const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

					return (
						Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!
							.Body.Kind === "Relay"
					);
				}).length,
		);

		expect(Ledger.Upstream).toBe(
			UPSTREAM_COUNT -
				Object.keys(NativeHandlers).filter((Key) => {
					const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

					return (
						Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!
							.Body.Kind === "Upstream"
					);
				}).length,
		);

		expect(Ledger.Discard).toBe(0);

		expect(Ledger.Native + Ledger.Relay + Ledger.Upstream).toBe(
			METHOD_COUNT,
		);

		expect(Object.keys(Ledger.Reasons)).toHaveLength(
			METHOD_COUNT - Object.keys(NativeHandlers).length,
		);

		for (const Reason of Object.values(Ledger.Reasons)) {
			expect(
				Reason.startsWith(ReasonRules.Relay) ||
					Reason.startsWith(ReasonRules.Upstream) ||
					Reason.startsWith("Cocoon:ReplyRouting:NoRendererSink:"),
			).toBe(true);
		}

		await expect(
			Registered.get("MainThreadCommandsShape").$getCommands(),
		).resolves.toEqual([]);

		await expect(
			Registered.get("MainThreadWindowShape").$getInitialState(),
		).resolves.toEqual({
			isActive: true,

			isFocused: true,
		});

		await expect(
			Registered.get("MainThreadThemingShape").$notDeclaredForGate(),
		).resolves.toBeUndefined();

		expect(Ledger.Discard).toBe(1);

		expect(
			Ledger.Reasons[
				"ExtHostRPC/MainThreadThemingShape/$notDeclaredForGate"
			],
		).toContain("Cocoon:MainContext:Unknown:");

		const SnapshotRow = Snapshot(Ledger);

		expect(SnapshotRow["Native"]).toBe(Ledger.Native);

		expect(SnapshotRow["Relay"]).toBe(Ledger.Relay);

		expect(SnapshotRow["Upstream"]).toBe(Ledger.Upstream);

		expect(SnapshotRow["Discard"]).toBe(Ledger.Discard);

		expect((SnapshotRow["Generated"] as any).Digest).toBe(DIGEST);
	});

	it("Relay hook receives relay calls", async () => {
		const RelayRow = {
			Evidence: "synthetic:relay",

			Kind: "Relay" as const,

			Method: "$provideHover",

			Reason: `${ReasonRules.Relay}ExtHostRPC/ExtHostLanguageFeaturesShape/$provideHover`,

			Shape: "ExtHostLanguageFeaturesShape",

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",
		};

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" &&
			Method === "$provideHover"
				? RelayRow
				: Classify(Name, Method);

		const Registered = new Map<string, any>();

		const RPC = {
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		};

		const Calls: Array<[string, string, any[]]> = [];

		const Ledger = RegisterMainContext(
			RPC,

			{ [RelayRow.Shape]: RelayRow.Shape },

			NewLedger(),

			(Surface, Method, Arguments) => {
				Calls.push([Surface, Method, Arguments]);

				return Promise.resolve("relayed");
			},

			undefined,

			RelayClassifier,
		);

		await expect(
			Registered.get(RelayRow.Shape)[RelayRow.Method](1, "a"),
		).resolves.toBe("relayed");

		expect(Calls).toEqual([[RelayRow.Surface, RelayRow.Method, [1, "a"]]]);

		expect(Ledger.Relay).toBe(1);

		expect(
			Ledger.Reasons[`${RelayRow.Surface}/${RelayRow.Method}`],
		).toBeUndefined();
	});

	it("Relay hook failure records a reason and propagates", async () => {
		const RelayRow = {
			Evidence: "synthetic:relay",

			Kind: "Relay" as const,

			Method: "$provideHover",

			Reason: `${ReasonRules.Relay}ExtHostRPC/ExtHostLanguageFeaturesShape/$provideHover`,

			Shape: "ExtHostLanguageFeaturesShape",

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",
		};

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" &&
			Method === "$provideHover"
				? RelayRow
				: Classify(Name, Method);

		const Registered = new Map<string, any>();

		const Ledger = RegisterMainContext(
			{
				set: (Identifier: string, Handler: any) =>
					Registered.set(Identifier, Handler),
			},

			{ [RelayRow.Shape]: RelayRow.Shape },

			NewLedger(),

			() => Promise.reject(new Error("Relay:Status:14:unavailable")),

			undefined,

			RelayClassifier,
		);

		await expect(
			Registered.get(RelayRow.Shape)[RelayRow.Method](),
		).rejects.toThrow("Relay:Status:14:unavailable");

		expect(Ledger.Relay).toBe(1);

		expect(Ledger.Reasons[`${RelayRow.Surface}/${RelayRow.Method}`]).toBe(
			`${ReasonRules.RelayFailed}${RelayRow.Surface}/${RelayRow.Method}:Relay:Status:14:unavailable`,
		);
	});

	it("Relay hook method-not-found rejection records passthrough and resolves undefined", async () => {
		const RelayRow = {
			Evidence: "synthetic:relay",

			Kind: "Relay" as const,

			Method: "$provideHover",

			Reason: `${ReasonRules.Relay}ExtHostRPC/ExtHostLanguageFeaturesShape/$provideHover`,

			Shape: "ExtHostLanguageFeaturesShape",

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",
		};

		const Key = `${RelayRow.Surface}/${RelayRow.Method}`;

		const Registered = new Map<string, any>();

		const Ledger = RegisterMainContext(
			{
				set: (Identifier: string, Handler: any) =>
					Registered.set(Identifier, Handler),
			},

			{ [RelayRow.Shape]: RelayRow.Shape },

			NewLedger(),

			() =>
				Promise.reject(
					new Error("Relay:Remote:-32601:Method 'x' not found"),
				),

			undefined,

			(Name: string, Method: string) =>
				Name === "ExtHostLanguageFeaturesShape" &&
				Method === "$provideHover"
					? RelayRow
					: Classify(Name, Method),
		);

		await expect(
			Registered.get(RelayRow.Shape)[RelayRow.Method](),
		).resolves.toBeUndefined();

		expect(Ledger.Relay).toBe(1);

		expect(Ledger.Upstream).toBe(0);

		expect(Ledger.Reasons[Key]).toBe(
			`${ReasonRules.RelayPassthrough}${Key}:Relay:Remote:-32601:Method 'x' not found`,
		);
	});

	it("Relay hook Unimplemented and non-method failures stay distinct", async () => {
		const RelayRow = {
			Evidence: "synthetic:relay",

			Kind: "Relay" as const,

			Method: "$provideHover",

			Reason: `${ReasonRules.Relay}ExtHostRPC/ExtHostLanguageFeaturesShape/$provideHover`,

			Shape: "ExtHostLanguageFeaturesShape",

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",
		};

		const Key = `${RelayRow.Surface}/${RelayRow.Method}`;

		const Registered = new Map<string, any>();

		const Ledger = RegisterMainContext(
			{
				set: (Identifier: string, Handler: any) =>
					Registered.set(Identifier, Handler),
			},

			{ [RelayRow.Shape]: RelayRow.Shape },

			NewLedger(),

			() => {
				throw new Error(
					"Relay:Status:12:Unimplemented: Method 'x' not found",
				);
			},

			undefined,

			(Name: string, Method: string) =>
				Name === "ExtHostLanguageFeaturesShape" &&
				Method === "$provideHover"
					? RelayRow
					: Classify(Name, Method),
		);

		await expect(
			Registered.get(RelayRow.Shape)[RelayRow.Method](),
		).resolves.toBeUndefined();

		expect(Ledger.Reasons[Key]).toBe(
			`${ReasonRules.RelayPassthrough}${Key}:Relay:Status:12:Unimplemented: Method 'x' not found`,
		);

		const Other = new Map<string, any>();

		const OtherLedger = RegisterMainContext(
			{
				set: (Identifier: string, Handler: any) =>
					Other.set(Identifier, Handler),
			},

			{ [RelayRow.Shape]: RelayRow.Shape },

			NewLedger(),

			() =>
				Promise.reject(
					new Error("Relay:Remote:-32000:Command 'x' not found"),
				),

			undefined,

			(Name: string, Method: string) =>
				Name === "ExtHostLanguageFeaturesShape" &&
				Method === "$provideHover"
					? RelayRow
					: Classify(Name, Method),
		);

		await expect(
			Other.get(RelayRow.Shape)[RelayRow.Method](),
		).rejects.toThrow("Relay:Remote:-32000:Command 'x' not found");

		expect(OtherLedger.Reasons[Key]).toBe(
			`${ReasonRules.RelayFailed}${Key}:Relay:Remote:-32000:Command 'x' not found`,
		);
	});

	it("Drive calls only declared ExtHostContext methods", () => {
		expect(DriveCalls).toHaveLength(5);

		const Declared = new Map<string, readonly string[]>(
			ReverseProtocolShapes.map((Row): [string, readonly string[]] => [
				Row.Name,

				Row.Methods,
			]),
		);

		for (const { Shape, Method } of [...DriveCalls, ...DeltaCalls]) {
			expect(Declared.get(Shape), `${Shape}/${Method}`).toContain(Method);
		}
	});

	it("telemetry hook observes $publicLog/$publicLog2 without changing classification", async () => {
		const Registered = new Map<string, any>();

		const RPC = {
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		};

		const Observed: Array<[string, string, any[]]> = [];

		const Ledger = RegisterMainContext(
			RPC,

			{ MainThreadTelemetryShape: "MainThreadTelemetryShape" },

			NewLedger(),

			undefined,

			(Surface, Method, Args) => {
				Observed.push([Surface, Method, Args]);
			},
		);

		const Handler = Registered.get("MainThreadTelemetryShape");

		await expect(
			Handler.$publicLog2("event", { a: 1 }),
		).resolves.toBeUndefined();

		await expect(
			Handler.$publicLog("event", { a: 1 }),
		).resolves.toBeUndefined();

		expect(Observed).toEqual([
			[
				"ExtHostRPC/MainThreadTelemetryShape",

				"$publicLog2",

				["event", { a: 1 }],
			],

			[
				"ExtHostRPC/MainThreadTelemetryShape",

				"$publicLog",

				["event", { a: 1 }],
			],
		]);

		const Kinds = [
			Classify("MainThreadTelemetryShape", "$publicLog2").Kind,

			Classify("MainThreadTelemetryShape", "$publicLog").Kind,
		];

		expect(Ledger.Relay).toBe(
			Kinds.filter((Kind) => Kind === "Relay").length,
		);

		expect(Ledger.Upstream).toBe(
			Kinds.filter((Kind) => Kind === "Upstream").length,
		);
	});
});
