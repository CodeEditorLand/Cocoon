/**
 * # Cocoon/Test/MainContext.test.ts: MainContext boundary gate.
 *
 * @module Test/MainContext
 *
 * ## Contract
 *
 * - `generated table matches Water Protocol and is internally consistent`:
 *   reads the derived `Source/Protocol/MainContext/Inventory.ts` projection of
 *   the sole `MainThreadProtocol.ts` method inventory and Water's generated
 *   `Configuration/Generated/MainContext.ts` metadata
 *   (`MAIN_CONTEXT_ROWS` 89 shapes sorted by `Shape`, `MAIN_CONTEXT_METHODS`
 *   565 methods sorted by `Surface` then `Method`); every shape row has
 *   `Surface = ExtHostRPC/<Shape>`, `Methods` equal to Water
 *   `Target/Protocol.json` `shapeMethods[Shape]`, `State: "ProductTile"`,
 *   `Corroborated`/`Product` true and `Relay`/`Upstream` counts matching its
 *   method rows; every method row is `Kind: "Relay"` (`Upstream` is reserved)
 *   with `observed:Harness/Events.json:` or `Rest:extHost.protocol:` evidence;
 *   `RELAY_COUNT`/`UPSTREAM_COUNT` match the rows; `DIGEST` equals
 *   SHA-256 over canonical method rows `Surface\tMethod\tKind\tEvidence\n`;
 *   `Find_Shape`/`Find_Method` resolve declared rows and `undefined` otherwise.
 * - `classifies every MainContext identifier and method`: 89 identifiers / 565
 *   `$` methods; `Classify` returns `Native` for the six `NativeHandlers` keys,
 *   the generated row kind (`Relay`/`Upstream`) with the generated `Evidence`
 *   and a non-empty `Cocoon:MainContext:<Kind>:` reason otherwise, and
 *   `Discard` with `Cocoon:MainContext:Unknown:` for an undeclared method;
 *   counts are Native 6, Relay 559, Upstream 0, Discard 0.
 * - `native handlers are declared protocol methods`: every `NativeHandlers` key
 *   parses as `ExtHostRPC/<Shape>/$method`, the shape is in `proxyOrder`, the
 *   method is in `shapeMethods[Shape]` and in the generated method table (no
 *   invented names).
 * - `every MainContext surface is partitioned in the Water route ledger`: reads
 *   Water `Target/Coverage.json`; all 89 `ExtHostRPC/<Shape>` surfaces are
 *   `route.declared`, appear in exactly one of `observed`, `policySkipped`,
 *   `unobservable`, `control`, `gap`, none is in `route.gap`, and
 *   `route.policyMissing` contains none of them.
 * - `every MainContext surface has a Water Policy row with evidence`: reads
 *   Water `Target/Policy.json`; all 89 `ExtHostRPC/MainThread*Shape` surfaces
 *   have a row with non-empty `Reason`, `Witness` and `Evidence`.
 * - `RegisterMainContext records native and relay calls`: registers
 *   all 89 identifiers against a fake RPC and invokes all 565 methods; every
 *   call is counted in the ledger (`Native` 6, `Relay` 559, `Upstream` 0,
 *   `Discard` 0), non-native calls record their reason, native replies match,
 *   and an undeclared method answers `undefined` with its `Discard` reason.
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
 *   `Drive` calls exist in `shapeMethods` of their `ExtHost*Shape`.
 * - `MUST` fail with a clear message when Water's ledger is absent
 *   (`WATER_TARGET` or sibling `Element/Water/Target`); no silent skip.
 *
 * ## Limits
 *
 * - Reads Water's `Target/` ledger at test time; it does not verify the compiled
 *   `MainContext` object from the Rest output.
 * - Checks `Policy.json` rows for presence and evidence only; Water's route gate
 *   owns `gap`/`unmatched`/`policyMissing` counts and `Emit::Gate` owns
 *   `ProductTile` promotions.
 */

import crypto from "node:crypto";

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { DeltaCalls, DriveCalls } from "../Source/Protocol/Drive.js";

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

const Here = path.dirname(fileURLToPath(import.meta.url));

const Target = ((): string => {
	const Candidates = [
		process.env["WATER_TARGET"],

		path.resolve(Here, "../../Water/Target"),

		path.resolve(Here, "../../../Element/Water/Target"),
	].filter(
		(Each): Each is string => typeof Each === "string" && Each.length > 0,
	);

	for (const Candidate of Candidates) {
		if (fs.existsSync(path.join(Candidate, "Protocol.json"))) {
			return Candidate;
		}
	}

	throw new Error(
		`Water ledger missing: expected Protocol.json under ${Candidates.join(", ")}; set WATER_TARGET`,
	);
})();

const Protocol: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Protocol.json"), "utf8"),
);

const Coverage: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Coverage.json"), "utf8"),
);

const Policy: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Policy.json"), "utf8"),
);

const Identifiers: string[] = Protocol.proxyOrder;

const ShapeRows = MAIN_CONTEXT_ROWS as readonly any[];

const MethodRows = MAIN_CONTEXT_METHODS as readonly any[];

function Methods(Shape: string): string[] {
	return (Protocol.shapeMethods[Shape] ?? []) as string[];
}

describe("MainContext boundary", () => {
	it("generated table matches Water Protocol and is internally consistent", () => {
		expect(MAIN_CONTEXT_COUNT).toBe(89);

		expect(ShapeRows).toHaveLength(89);

		expect(METHOD_COUNT).toBe(565);

		expect(MethodRows).toHaveLength(565);

		expect(RELAY_COUNT).toBe(565);

		expect(UPSTREAM_COUNT).toBe(0);

		expect(RELAY_COUNT).toBe(
			MethodRows.filter((Row) => Row.Kind === "Relay").length,
		);

		expect(UPSTREAM_COUNT).toBe(
			MethodRows.filter((Row) => Row.Kind === "Upstream").length,
		);

		expect(RELAY_COUNT + UPSTREAM_COUNT).toBe(METHOD_COUNT);

		const Shapes = ShapeRows.map((Row) => Row.Shape);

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
			expect(Row.Kind).toBe("Relay");

			expect(Row.Evidence.length).toBeGreaterThan(0);

			expect(Row.Surface).toBe(SurfaceOf(Row.Shape));

			expect(Identifiers).toContain(Row.Shape);

			expect(Methods(Row.Shape)).toContain(Row.Method);

			const Key = `${Row.Surface}/${Row.Method}`;

			expect(Keys.has(Key), Key).toBe(false);

			Keys.add(Key);

			expect(Key >= Previous, Key).toBe(true);

			Previous = Key;

			(MethodCounts[Row.Surface] ??= {
				Relay: 0,

				Upstream: 0,
			})[Row.Kind as "Relay" | "Upstream"] += 1;

			expect([
				`observed:Harness/Events.json:${Key}`,

				`Rest:extHost.protocol:${Key}`,
			]).toContain(Row.Evidence);
		}

		for (const Row of ShapeRows) {
			expect(Row.Surface).toBe(SurfaceOf(Row.Shape));

			expect(Row.Methods).toEqual([...Methods(Row.Shape)].sort());

			expect(Row.State).toBe("ProductTile");

			expect(Row.Corroborated).toBe(true);

			expect(Row.Product).toBe(true);

			const Count = MethodCounts[Row.Surface] ?? {
				Relay: 0,
				Upstream: 0,
			};

			expect(Row.Relay).toBe(Count.Relay);

			expect(Row.Upstream).toBe(Count.Upstream);

			expect(Row.Relay + Row.Upstream).toBe(Row.Methods.length);

			expect(Find_Shape(Row.Surface)).toEqual(Row);
		}

		expect(Find_Shape("ExtHostRPC/MainThreadMissingShape")).toBeUndefined();

		expect(
			Find_Method("ExtHostRPC/MainThreadMissingShape", "$x"),
		).toBeUndefined();

		for (const Row of MethodRows.slice(0, 20)) {
			expect(Find_Method(Row.Surface, Row.Method)).toEqual(Row);
		}

		const Canonical = MethodRows.map(
			(Row) =>
				`${Row.Surface}\t${Row.Method}\t${Row.Kind}\t${Row.Evidence}\n`,
		).join("");

		expect(
			crypto.createHash("sha256").update(Canonical).digest("hex"),
		).toBe(DIGEST);

		expect(Generated).toEqual({
			Digest: DIGEST,

			Methods: METHOD_COUNT,

			Relay: RELAY_COUNT,

			Shapes: MAIN_CONTEXT_COUNT,

			Upstream: UPSTREAM_COUNT,
		});
	});

	it("classifies every MainContext identifier and method", () => {
		expect(Identifiers).toHaveLength(89);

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

					expect(Row.Kind).toBe(GeneratedRow!.Kind);

					expect(Row.Evidence).toBe(GeneratedRow!.Evidence);

					expect(Row.Reason).toBe(
						`${ReasonRules[Row.Kind as "Relay" | "Upstream"]}${Key}`,
					);

					expect(Reasons.has(Row.Reason), Row.Reason).toBe(false);

					Reasons.add(Row.Reason);
				}
			}
		}

		expect(Total).toBe(565);

		expect(Kinds["Native"]).toBe(6);

		expect(Kinds["Native"]).toBe(Object.keys(NativeHandlers).length);

		let NativeRelay = 0;

		let NativeUpstream = 0;

		for (const Key of Object.keys(NativeHandlers)) {
			const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

			if (
				Find_Method(
					`ExtHostRPC/${Match[1]}`,

					Match[2]!,
				)!.Kind === "Relay"
			)
				NativeRelay += 1;
			else NativeUpstream += 1;
		}

		expect(Kinds["Relay"]).toBe(RELAY_COUNT - NativeRelay);

		expect(Kinds["Upstream"]).toBe(UPSTREAM_COUNT - NativeUpstream);

		expect(Kinds["Relay"]).toBe(559);

		expect(Kinds["Upstream"]).toBe(0);

		expect(Kinds["Discard"]).toBe(0);

		expect(
			Kinds["Native"] +
				Kinds["Relay"] +
				Kinds["Upstream"] +
				Kinds["Discard"],
		).toBe(Total);

		expect(Reasons.size).toBe(Total - 6);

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

		expect(Keys).toHaveLength(6);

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

	it("every MainContext surface is partitioned in the Water route ledger", () => {
		const Declared = new Set<string>(Coverage.route.declared);

		const Surfaces = Identifiers.map(SurfaceOf);

		expect(Surfaces.filter((Each) => !Declared.has(Each))).toEqual([]);

		const Buckets: Array<[string, Set<string>]> = [
			["observed", new Set<string>(Coverage.route.observed)],

			["policySkipped", new Set<string>(Coverage.route.policySkipped)],

			["unobservable", new Set<string>(Coverage.route.unobservable)],

			["control", new Set<string>(Coverage.route.control)],

			["gap", new Set<string>(Coverage.route.gap)],
		];

		const Missing: string[] = [];

		const Multiple: string[] = [];

		for (const Surface of Surfaces) {
			const Hits = Buckets.filter(([, Set]) => Set.has(Surface)).map(
				([Name]) => Name,
			);

			if (Hits.length === 0) Missing.push(Surface);

			if (Hits.length > 1) {
				Multiple.push(`${Surface}:${Hits.join(",")}`);
			}
		}

		expect(Missing).toEqual([]);

		expect(Multiple).toEqual([]);

		expect(
			(Coverage.route.gap as string[]).filter((Each) =>
				Surfaces.includes(Each),
			),
		).toEqual([]);

		expect(
			(Coverage.route.policyMissing as string[]).filter((Each) =>
				Surfaces.includes(Each),
			),
		).toEqual([]);
	});

	it("every MainContext surface has a Water Policy row with evidence", () => {
		const Rows = new Map<string, any>(
			(Policy.surfaces as any[]).map((Row) => [Row.Surface, Row]),
		);

		for (const Shape of Identifiers) {
			const Surface = SurfaceOf(Shape);

			const Row = Rows.get(Surface);

			expect(Row, Surface).toBeDefined();

			expect(String(Row.Reason ?? "").length).toBeGreaterThan(0);

			expect(
				Array.isArray(Row.Witness) ? Row.Witness.length : 0,
			).toBeGreaterThan(0);

			expect(
				Array.isArray(Row.Evidence) ? Row.Evidence.length : 0,
			).toBeGreaterThan(0);
		}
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

		expect(Registered.size).toBe(89);

		let Calls = 0;

		for (const Shape of Identifiers) {
			const Handler = Registered.get(Shape);

			expect(Handler, Shape).toBeDefined();

			expect(Handler.then).toBeUndefined();

			for (const Method of Methods(Shape)) {
				const Result = Handler[Method]();

				if (Result && typeof Result.then === "function") {
					await Result;
				}

				Calls += 1;
			}
		}

		expect(Calls).toBe(565);

		expect(Ledger.Native).toBe(6);

		expect(Ledger.Relay).toBe(
			RELAY_COUNT -
				Object.keys(NativeHandlers).filter((Key) => {
					const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

					return (
						Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!
							.Kind === "Relay"
					);
				}).length,
		);

		expect(Ledger.Upstream).toBe(
			UPSTREAM_COUNT -
				Object.keys(NativeHandlers).filter((Key) => {
					const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

					return (
						Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!
							.Kind === "Upstream"
					);
				}).length,
		);

		expect(Ledger.Discard).toBe(0);

		expect(Ledger.Native + Ledger.Relay + Ledger.Upstream).toBe(565);

		expect(Object.keys(Ledger.Reasons)).toHaveLength(565 - 6);

		for (const Reason of Object.values(Ledger.Reasons)) {
			expect(
				Reason.startsWith(ReasonRules.Relay) ||
					Reason.startsWith(ReasonRules.Upstream),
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

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",

			Shape: "ExtHostLanguageFeaturesShape",
		};

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" && Method === "$provideHover"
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

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",

			Shape: "ExtHostLanguageFeaturesShape",
		};

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" && Method === "$provideHover"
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

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",

			Shape: "ExtHostLanguageFeaturesShape",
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

			Surface: "ExtHostRPC/ExtHostLanguageFeaturesShape",

			Shape: "ExtHostLanguageFeaturesShape",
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
		).rejects.toThrow(
			"Relay:Remote:-32000:Command 'x' not found",
		);

		expect(OtherLedger.Reasons[Key]).toBe(
			`${ReasonRules.RelayFailed}${Key}:Relay:Remote:-32000:Command 'x' not found`,
		);
	});

	it("Drive calls only declared ExtHostContext methods", () => {
		expect(DriveCalls).toHaveLength(5);

		for (const { Shape, Method } of [...DriveCalls, ...DeltaCalls]) {
			expect(Methods(Shape), `${Shape}/${Method}`).toContain(Method);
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
