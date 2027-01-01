/**
 * # Cocoon/Test/Protocol/MainThreadProtocolGeneration.test.ts: golden and exhaustiveness checks for the generated MainThread protocol contract table.
 *
 * @module Test/Protocol/MainThreadProtocolGeneration
 *
 * ## Contract
 *
 * - `generated provenance names the Maintain generator and current facts/policy`:
 *   the generated module's provenance names `Maintain Codegen MainThreadProtocol`,
 *   the typed Rest protocol rows (`Target/Knowledge.redb#Upstream.VSCodeProtocol`)
 *   and the authored policy path; the Rust drift gate is
 *   `Maintain Codegen MainThreadProtocol --Check`.
 * - `emits every MainThread shape and the canonical protocol digest`:
 *   `MainThreadShapeRows` carries one row for every upstream `MainThread*`
 *   shape (with and without methods) with `Surface`,
 *   `State: "ProductTile"`, `Corroborated`/`Product` true, and
 *   `MainThreadProtocolDigest` equals SHA-256 over the canonical
 *   `Surface\tMethod\tRelay\tRest:extHost.protocol:<Surface>/<Method>\n` rows.
 * - `every generated MainThread method has an explicit ownership contract, wire and parameter-shape row`:
 *   requires one generated row per upstream `MainThread*Shape` method with a
 *   valid owner, non-empty reason, matching wire name, matching parameter
 *   shape and the explicit RawRelay/MountainForward/StockReply/MountainReply/
 *   RequiresReplyRouting/EventForwarding/Refresh/SideEffect/ProviderIDOwner/
 *   ObjectKey/Guard/Origin contract fields.
 * - `no implicit Split and no both-path row without explicit side-effect contract`:
 *   all generated rows are StockRenderer (Mountain 0, explicit authored Split 0);
 *   no row raw-relays and Mountain-forwards unless it is an explicit Split
 *   with SideEffect NonOverlapping; raw method contracts cover every bare
 *   method name and every shared method name has an explicit union contract.
 * - `payload mappings cover RelayParameters lookups and upstream rows`:
 *   `RelayParameters.ts` reads `MainThreadPayloadByMethod` with no hand
 *   `case "$method"` table, the legacy payload aliases resolve through it, and
 *   every generated row's payload mapping is valid for its declared parameters
 *   unless explicitly drift-flagged.
 * - `parameter shapes and payloads are derived at load from method rows`:
 *   `MainThreadMethodRows` and `MainThreadRawMethodContracts` are decoded at
 *   load by thin `Decode*` helpers from the positional value arrays
 *   `MainThreadMethodRowValues` / `MainThreadRawMethodContractValues` (field
 *   names and parameter objects are not emitted per row);
 *   `MainThreadParameterShapes` and `MainThreadPayloadByMethod` are load-time
 *   projections of `MainThreadMethodRows` (plus the generated legacy payload
 *   aliases), so the module never emits duplicated field-name, parameter or
 *   payload tables and the equality assertions below hold by construction.
 * - `ownership is derived from stock MainThread customers with no authored ownership exceptions`:
 *   every row has a stock MainThread customer under the pinned upstream
 *   directory, the row is StockRenderer, its reason names that customer, and
 *   the authored Ownership policy sections are empty.
 *
 * ## Limits
 *
 * - Static: reads the generated module, its typed policy projection, stock
 *   MainThread customers and `RelayParameters.ts`; does not build, run a server
 *   or execute Relay. Upstream facts now live in `Target/Knowledge.redb` and
 *   the authored policy lives in the Maintain typed owner
 *   `Codegen/Generator/MainThreadProtocol/Policy.rs`; neither is read from JSON
 *   here.
 */

import crypto from "node:crypto";

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	MainThreadLegacyWireRows,
	MainThreadMethodRows,
	MainThreadMethodTable,
	MainThreadParameterShapes,
	MainThreadPayloadByMethod,
	MainThreadPayloadDriftMethods,
	MainThreadProtocolDigest,
	MainThreadProtocolProvenance,
	MainThreadRawMethodContracts,
	MainThreadShapeRows,
} from "../../Source/Protocol/Generated/MainThreadProtocol.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Cocoon = path.resolve(Here, "../..");

const Workspace = path.resolve(Cocoon, "../..");

const RelayParametersPath = path.join(
	Workspace,

	"Element/Cocoon/Source/Protocol/Relay/Function/Method/RelayParameters.ts",
);

const UpstreamKeys = Object.keys(MainThreadMethodRows).sort();

const ContractKeys = [
	"RawRelay",

	"MountainForward",

	"StockReply",

	"MountainReply",

	"RequiresReplyRouting",

	"EventForwarding",

	"Refresh",

	"SideEffect",

	"ProviderIDOwner",

	"ObjectKey",

	"Guard",

	"Origin",
] as const;

describe("MainThread protocol generation", () => {
	it("generated provenance names the Maintain generator and current facts/policy", () => {
		expect(MainThreadProtocolProvenance.Schema).toBe(
			"Land.MainThreadProtocolTable/1",
		);

		expect(MainThreadProtocolProvenance.ContractSchema).toBe(
			"Land.MainThreadOwnershipContract/1",
		);

		expect(MainThreadProtocolProvenance.FactsPath).toBe(
			"Target/Knowledge.redb#Upstream.VSCodeProtocol",
		);

		expect(MainThreadProtocolProvenance.PolicyPath).toBe(
			"Element/Maintain/CodegenMainThreadProtocol/Source/MainThreadProtocol/Policy.rs",
		);

		const Rows = Object.values(MainThreadMethodRows);

		const MethodShapes = new Set(
			UpstreamKeys.map((Key) => Key.slice(0, Key.indexOf("/"))),
		);

		expect(MainThreadProtocolProvenance.MethodCount).toBe(
			UpstreamKeys.length,
		);

		expect(MainThreadProtocolProvenance.ShapeCount).toBe(MethodShapes.size);

		expect(MainThreadProtocolProvenance.ShapeRowCount).toBe(
			Object.keys(MainThreadShapeRows).length,
		);

		expect(MainThreadProtocolProvenance.LegacyWireRowCount).toBe(
			Object.keys(MainThreadLegacyWireRows).length,
		);

		expect(MainThreadProtocolProvenance.PayloadRowCount).toBe(
			Object.keys(MainThreadPayloadByMethod).length,
		);

		expect(MainThreadProtocolProvenance.DriftPayloadRowCount).toBe(
			MainThreadPayloadDriftMethods.length,
		);

		expect(MainThreadProtocolProvenance.StockOnlyRowCount).toBe(
			Rows.filter((Row) => Row.Owner === "StockRenderer").length,
		);

		expect(MainThreadProtocolProvenance.MountainOwnedRowCount).toBe(
			Rows.filter((Row) => Row.Owner === "Mountain").length,
		);

		expect(MainThreadProtocolProvenance.ExplicitSplitRowCount).toBe(
			Rows.filter((Row) => Row.Owner === "Split").length,
		);

		expect(MainThreadProtocolProvenance.AwaitRendererReplyCount).toBe(
			Rows.filter((Row) => Row.StockReply === "AwaitRenderer").length,
		);

		expect(MainThreadProtocolProvenance.ReplyRoutingRequiredCount).toBe(
			Rows.filter((Row) => Row.RequiresReplyRouting).length,
		);

		expect(
			MainThreadProtocolProvenance.AuthoredOwnershipExceptionCount,
		).toBe(0);

		expect(MainThreadProtocolProvenance.RefreshRouteCount).toBe(0);

		expect(MainThreadProtocolProvenance.RawMethodContractCount).toBe(
			Object.keys(MainThreadRawMethodContracts).length,
		);

		expect(MainThreadProtocolProvenance.AmbiguousRawMethodCount).toBe(
			Object.values(MainThreadRawMethodContracts).filter(
				(Contract) => Contract.Ambiguous === true,
			).length,
		);
	});

	it("emits every MainThread shape and the canonical protocol digest", () => {
		const Shapes = Object.values(MainThreadShapeRows);

		expect(MainThreadProtocolProvenance.ShapeRowCount).toBe(Shapes.length);

		const Names = Shapes.map((Row) => Row.Shape);

		expect(Names).toEqual([...Names].sort());

		expect(new Set(Names).size).toBe(Names.length);

		const MethodShapes = new Set(
			Object.keys(MainThreadMethodRows).map((Key) =>
				Key.slice(0, Key.indexOf("/")),
			),
		);

		expect(MainThreadProtocolProvenance.ShapeCount).toBe(MethodShapes.size);

		for (const Shape of [
			"MainThreadInteractiveShape",

			"MainThreadMeteredConnectionShape",

			"MainThreadThemingShape",
		]) {
			expect(MainThreadShapeRows[Shape]).toBeDefined();

			expect(MethodShapes.has(Shape)).toBe(false);
		}

		for (const Row of Shapes) {
			expect(Row.Surface).toBe(`ExtHostRPC/${Row.Shape}`);

			expect(Row.State).toBe("ProductTile");

			expect(Row.Corroborated).toBe(true);

			expect(Row.Product).toBe(true);

			expect(MainThreadShapeRows[Row.Shape]).toEqual(Row);
		}

		const Canonical = Object.keys(MainThreadMethodRows)
			.sort()
			.map((Key) => {
				const Row = MainThreadMethodRows[Key]!;

				const Surface = `ExtHostRPC/${Row.Shape}`;

				return `${Surface}\t${Row.Method}\tRelay\tRest:extHost.protocol:${Surface}/${Row.Method}\n`;
			})
			.join("");

		expect(
			crypto.createHash("sha256").update(Canonical).digest("hex"),
		).toBe(MainThreadProtocolDigest);
	});

	it("every generated MainThread method has an explicit ownership contract, wire and parameter-shape row", () => {
		expect(UpstreamKeys.length).toBeGreaterThan(0);

		expect(MainThreadProtocolProvenance.MethodCount).toBe(
			UpstreamKeys.length,
		);

		expect(MainThreadProtocolProvenance.ShapeCount).toBe(
			new Set(UpstreamKeys.map((Key) => Key.slice(0, Key.indexOf("/"))))
				.size,
		);

		for (const Key of UpstreamKeys) {
			const Row = MainThreadMethodRows[Key];

			expect(Row, `missing generated row for ${Key}`).toBeDefined();

			if (!Row) continue;

			expect(`${Row.Shape}/${Row.Method}`).toBe(Key);

			expect(["StockRenderer", "Mountain", "Split"]).toContain(Row.Owner);

			expect(Row.Reason.length).toBeGreaterThan(0);

			expect(MainThreadMethodTable[Key]).toBe(Row.Wire);

			expect(Row.Wire.length).toBeGreaterThan(0);

			expect(MainThreadParameterShapes[Key]).toEqual(Row.Parameters);

			expect(Array.isArray(Row.Parameters)).toBe(true);

			expect([
				"Positional",

				"Object",

				"ShowTextDocument",

				"ChatBuffers",
			]).toContain(Row.Payload.Kind);

			for (const Field of ContractKeys) {
				expect(
					Field in Row,

					`${Key} is missing explicit contract field ${Field}`,
				).toBe(true);
			}

			const ReturnsValue = Row.ReturnType !== "void";

			const EventLike =
				Row.Event === true || Row.Method.startsWith("$emit");

			expect(Row.RawRelay).toBe(Row.Owner !== "Mountain");

			expect(Row.MountainForward).toBe(
				Row.Owner === "Mountain" || Row.Owner === "Split",
			);

			expect(["None", "AwaitRenderer"]).toContain(Row.StockReply);

			expect(["None", "RelayResult"]).toContain(Row.MountainReply);

			expect(Row.StockReply === "AwaitRenderer").toBe(
				Row.Owner === "StockRenderer" && ReturnsValue,
			);

			expect(Row.MountainReply === "RelayResult").toBe(
				Row.Owner === "Mountain" || Row.Owner === "Split",
			);

			expect(Row.RequiresReplyRouting).toBe(
				Row.StockReply === "AwaitRenderer" ||
					(Row.MountainReply === "RelayResult" && ReturnsValue),
			);

			expect([
				"None",

				"StockOnly",

				"MountainOnly",

				"NonOverlapping",
			]).toContain(Row.SideEffect);

			if (Row.Owner === "StockRenderer") {
				expect(["None", "StockOnly"]).toContain(Row.SideEffect);
			}

			if (Row.Owner === "Mountain") {
				expect(["None", "MountainOnly"]).toContain(Row.SideEffect);
			}

			expect([
				"None",

				"RawOnly",

				"MountainAndSky",

				"RefreshRoute",
			]).toContain(Row.EventForwarding);

			expect(Row.EventForwarding !== "None").toBe(EventLike);

			expect(Row.Refresh !== null).toBe(
				Row.EventForwarding === "RefreshRoute",
			);

			if (Row.Refresh) {
				expect(Row.Refresh.Feature.length).toBeGreaterThan(0);

				expect(Row.Refresh.SkyChannel.length).toBeGreaterThan(0);

				expect(Row.Refresh.MountainEffect.length).toBeGreaterThan(0);
			}

			expect(Row.Register).toBe(Row.ProviderIDOwner !== null);

			if (Row.ProviderIDOwner) {
				expect(Row.ProviderIDOwner.Namespace.length).toBeGreaterThan(0);

				expect(Row.ProviderIDOwner.Key).toBe(Key);

				expect(["Stock", "Mountain", "Sky"]).toContain(
					Row.ProviderIDOwner.MintedBy,
				);
			}

			expect(Row.ObjectKey.length).toBeGreaterThan(0);

			expect([
				"ExtHost",

				"MountainNative",

				"Wind",

				"Test",

				"Native",

				"Any",
			]).toContain(Row.Origin);

			if (Row.Owner === "Split") {
				expect(Row.Guard).toBeNull();
			} else {
				expect(Row.Guard).not.toBeNull();

				expect(["NativeExtensionHostRPC", "OriginExtHost"]).toContain(
					Row.Guard?.Condition,
				);

				expect(["Stock", "Mountain"]).toContain(Row.Guard?.YieldTo);
			}
		}
	});

	it("emits no implicit Split and no both-path row without an explicit side-effect contract", () => {
		const Counts = { Mountain: 0, Split: 0, StockRenderer: 0 };

		let AwaitRenderer = 0;

		let ReplyRouting = 0;

		for (const Row of Object.values(MainThreadMethodRows)) {
			Counts[Row.Owner] += 1;

			if (Row.StockReply === "AwaitRenderer") AwaitRenderer += 1;

			if (Row.RequiresReplyRouting) ReplyRouting += 1;

			expect(
				Row.RawRelay && Row.MountainForward,

				`${Row.Shape}/${Row.Method} raw-relays and Mountain-forwards without an explicit non-overlapping side-effect contract`,
			).toBe(false);

			expect(
				Row.Owner === "Split" &&
					Row.RawRelay &&
					Row.MountainForward &&
					Row.SideEffect === "NonOverlapping",
			).toBe(Row.Owner === "Split");
		}

		expect(Counts.Mountain).toBe(0);

		expect(Counts.Split).toBe(0);

		expect(Counts.StockRenderer).toBe(UpstreamKeys.length);

		expect(AwaitRenderer).toBe(
			MainThreadProtocolProvenance.AwaitRendererReplyCount,
		);

		expect(ReplyRouting).toBe(
			MainThreadProtocolProvenance.ReplyRoutingRequiredCount,
		);

		const RowsByName = new Map<
			string,
			Array<(typeof MainThreadMethodRows)[string]>
		>();

		for (const Row of Object.values(MainThreadMethodRows)) {
			const Name = Row.Method.replace(/^\$/, "");

			const Bucket = RowsByName.get(Name);

			if (Bucket) Bucket.push(Row);
			else RowsByName.set(Name, [Row]);
		}

		expect(Object.keys(MainThreadRawMethodContracts).sort()).toEqual(
			[...RowsByName.keys()].sort(),
		);

		let Ambiguous = 0;

		for (const [Name, Rows] of RowsByName) {
			const Contract = MainThreadRawMethodContracts[Name];

			expect(
				Contract,

				`missing raw method contract for ${Name}`,
			).toBeDefined();

			if (!Contract) continue;

			const Owners = new Set(Rows.map((Row) => Row.Owner));

			expect(Owners.size).toBe(1);

			expect(Contract.Owner).toBe([...Owners][0]);

			expect(Contract.Ambiguous).toBe(Rows.length > 1);

			if (Rows.length > 1) Ambiguous += 1;

			expect(Contract.Shapes).toEqual(
				[...new Set(Rows.map((Row) => Row.Shape))].sort(),
			);

			expect(Contract.RawRelay).toBe(Rows.some((Row) => Row.RawRelay));

			expect(Contract.MountainForward).toBe(
				Rows.some((Row) => Row.MountainForward),
			);

			expect(Contract.RequiresReplyRouting).toBe(
				Rows.some((Row) => Row.RequiresReplyRouting),
			);

			if (
				Contract.RawRelay &&
				Contract.MountainForward &&
				!Contract.RequiresReplyRouting
			) {
				expect(Contract.SideEffect).toBe("NonOverlapping");
			}

			expect(Contract.Reason.length).toBeGreaterThan(0);
		}

		expect(Object.keys(MainThreadRawMethodContracts)).toHaveLength(
			MainThreadProtocolProvenance.RawMethodContractCount,
		);

		expect(Ambiguous).toBe(
			MainThreadProtocolProvenance.AmbiguousRawMethodCount,
		);
	});

	it("preserves migrated wire names, legacy rows and payload mappings", () => {
		expect(
			MainThreadMethodTable["MainThreadCommandsShape/$executeCommand"],
		).toBe("executeCommand");

		expect(
			MainThreadMethodTable[
				"MainThreadTerminalServiceShape/$registerProfileProvider"
			],
		).toBe("Terminal.RegisterProfileProvider");

		expect(
			MainThreadMethodTable["MainThreadFileSystemShape/$readFile"],
		).toBe("fs.readFile");

		expect(
			MainThreadMethodTable["MainThreadSCMShape/$registerSourceControl"],
		).toBe("$scm:registerSourceControl");

		expect(
			MainThreadMethodTable["MainThreadWebviewsShape/$setOptions"],
		).toBe("webview.setOptions");

		expect(Object.keys(MainThreadLegacyWireRows).sort()).toEqual([
			"MainThreadOutputServiceShape/$show",

			"MainThreadQuickOpenShape/$showInputBox",

			"MainThreadTerminalServiceShape/$resize",

			"MainThreadTextEditorsShape/$showTextDocument",

			"MainThreadWorkspaceShape/$saveAs",
		]);

		expect(
			MainThreadLegacyWireRows[
				"MainThreadTextEditorsShape/$showTextDocument"
			],
		).toBe("showTextDocument");

		expect(MainThreadPayloadByMethod["$tryShowTextDocument"]).toEqual({
			Kind: "ShowTextDocument",
		});

		expect(MainThreadPayloadByMethod["$tryStartChatRequest"]).toEqual({
			ArgumentIndex: 3,

			Kind: "ChatBuffers",
		});

		expect(MainThreadPayloadByMethod["$readFile"]).toEqual({
			Fields: { options: 1, path: 0, uri: 0 },

			Kind: "Object",
		});
	});

	it("payload mappings cover RelayParameters lookups and generated rows", () => {
		const RelayParameters = fs.readFileSync(RelayParametersPath, "utf8");

		expect(RelayParameters).toContain("MainThreadPayloadByMethod");

		expect(RelayParameters).not.toMatch(/case "\$/);

		for (const Method of [
			"$showTextDocument",

			"$findFiles",

			"$findTextInFiles",
		]) {
			expect(
				MainThreadPayloadByMethod[Method],

				`legacy payload alias ${Method} has no generated payload mapping`,
			).toBeDefined();
		}

		expect(MainThreadPayloadByMethod["$showTextDocument"]).toEqual({
			Kind: "ShowTextDocument",
		});

		expect(MainThreadPayloadByMethod["$findFiles"]).toEqual({
			Fields: { exclude: 2, folder: 1, include: 0, maxResults: 3 },

			Kind: "Object",
		});

		expect(MainThreadPayloadByMethod["$findTextInFiles"]).toEqual({
			Fields: { folder: 1, options: 2, pattern: 0 },

			Kind: "Object",
		});

		for (const Key of UpstreamKeys) {
			const Row = MainThreadMethodRows[Key];

			if (!Row) continue;

			expect(
				MainThreadPayloadByMethod[Row.Method],

				`missing payload mapping for ${Key}`,
			).toEqual(Row.Payload);

			if (Row.Payload.Kind === "Object") {
				const Allowed = MainThreadPayloadDriftMethods.includes(
					Row.Method,
				);

				for (const Index of Object.values(Row.Payload.Fields)) {
					if (Allowed) continue;

					expect(
						Index,

						`${Key} field index ${Index} exceeds ${Row.Parameters.length} parameters`,
					).toBeLessThan(Row.Parameters.length);
				}
			}
		}

		expect(MainThreadProtocolProvenance.DriftPayloadRowCount).toBe(
			MainThreadPayloadDriftMethods.length,
		);
	});

	it("derives ownership from stock MainThread customers with no authored ownership exceptions", () => {
		const StockDirectory = path.join(
			Workspace,

			"Dependency/Microsoft/Dependency/Editor/src/vs/workbench/api/browser",
		);

		const StockFiles = fs
			.readdirSync(StockDirectory)
			.filter(
				(Name) => Name.startsWith("mainThread") && Name.endsWith(".ts"),
			)
			.sort();

		const ShapeCustomers = new Map<
			string,
			Array<{ File: string; Class: string; Methods: Set<string> }>
		>();

		const MatchBrace = (Text: string, Start: number): number => {
			let Depth = 0;

			for (let Index = Start; Index < Text.length; Index += 1) {
				if (Text[Index] === "{") Depth += 1;
				else if (Text[Index] === "}") {
					Depth -= 1;

					if (Depth === 0) return Index;
				}
			}

			return -1;
		};

		for (const File of StockFiles) {
			const Text = fs.readFileSync(
				path.join(StockDirectory, File),

				"utf8",
			);

			const ClassPattern =
				/\bclass\s+([A-Za-z0-9_]+)(?:\s+extends\s+[^{]+?)?\s+implements\s+([^{]+)\{/g;

			let Match: RegExpExecArray | null;

			while ((Match = ClassPattern.exec(Text)) !== null) {
				const ClassName = Match[1]!;

				const Shapes = Match[2]!
					.split(",")
					.map((Entry) => {
						const Trimmed = Entry.trim();

						const Token = Trimmed.split(".").pop() ?? Trimmed;

						return /^MainThread\w+Shape\d*$/.test(Token)
							? Token
							: undefined;
					})
					.filter((Entry): Entry is string => Boolean(Entry));

				if (Shapes.length === 0) continue;

				const Brace = Text.indexOf("{", Match.index);

				const End = MatchBrace(Text, Brace);

				if (End < 0) continue;

				const Body = Text.slice(Brace + 1, End);

				const Methods = new Set<string>();

				const MethodPattern =
					/(?:^|\n)[ \t]*(?:(?:public|private|protected|static|async|override|readonly|get|set)\s+)*(\$[A-Za-z_][A-Za-z0-9_$]*)\s*(?:<[^\n]*>)?\s*\(/g;

				let MethodMatch: RegExpExecArray | null;

				while ((MethodMatch = MethodPattern.exec(Body)) !== null) {
					Methods.add(MethodMatch[1]!);
				}

				for (const Shape of Shapes) {
					const Bucket = ShapeCustomers.get(Shape) ?? [];

					Bucket.push({ Class: ClassName, File, Methods });

					ShapeCustomers.set(Shape, Bucket);
				}
			}
		}

		const Counts = { Mountain: 0, Split: 0, StockRenderer: 0 };

		for (const Key of UpstreamKeys) {
			const Row = MainThreadMethodRows[Key]!;

			const Customer = (ShapeCustomers.get(Row.Shape) ?? []).find(
				(Entry) => Entry.Methods.has(Row.Method),
			);

			expect(
				Customer,

				`${Key} has no stock MainThread customer`,
			).toBeDefined();

			const ExpectedOwner = Customer ? "StockRenderer" : "Mountain";

			expect(Row.Owner, `${Key} derived owner`).toBe(ExpectedOwner);

			Counts[Row.Owner] += 1;

			if (Customer) {
				expect(Row.Reason).toContain(
					`${Customer.File}#${Customer.Class}`,
				);
			} else {
				expect(Row.Reason).toContain("no stock MainThread customer");
			}
		}

		expect(Counts.Mountain).toBe(0);

		expect(Counts.Split).toBe(0);

		expect(Counts.StockRenderer).toBe(UpstreamKeys.length);

		expect(
			MainThreadProtocolProvenance.AuthoredOwnershipExceptionCount,
		).toBe(0);

		expect(MainThreadProtocolProvenance.RefreshRouteCount).toBe(0);

		expect(MainThreadPayloadDriftMethods).toHaveLength(
			MainThreadProtocolProvenance.DriftPayloadRowCount,
		);

		expect([...MainThreadPayloadDriftMethods].sort()).toEqual([
			"$findFiles",

			"$mkdir",

			"$readFile",

			"$readdir",

			"$startFileSearch",

			"$stat",

			"$writeFile",
		]);
	});
});
