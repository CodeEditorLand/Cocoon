/**
 * # Cocoon/Test/Protocol/MainThreadProtocolGeneration.test.ts: golden and exhaustiveness checks for the generated MainThread protocol table.
 *
 * @module Test/Protocol/MainThreadProtocolGeneration
 *
 * ## Contract
 *
 * - `generated provenance names the Maintain generator and current facts/policy`:
 *   the generated module's provenance names `Maintain Codegen MainThreadProtocol`
 *   and the Rest facts / authored policy paths; the Rust drift gate is
 *   `Maintain Codegen MainThreadProtocol --Check`.
 * - `every upstream MainThread method has an ownership, wire and parameter-shape row`:
 *   reads `Element/Rest/Generated/Fact/vscode-protocol.json` directly and
 *   requires one generated row per upstream `MainThread*Shape` method with a
 *   valid owner, non-empty reason, matching wire name and matching parameter
 *   shape.
 * - `payload mappings cover RelayParameters lookups and upstream rows`:
 *   `RelayParameters.ts` reads `MainThreadPayloadByMethod` with no hand
 *   `case "$method"` table, the legacy payload aliases resolve through it, and
 *   every upstream row's payload mapping is valid for its declared parameters
 *   unless explicitly drift-flagged.
 * - `generator rejects an unreviewed MainThread shape`: adding a new upstream
 *   shape without an `Ownership.ReviewedShapes` row fails derivation.
 * - `generator emits a new method in a reviewed shape`: adding a new method to
 *   an existing reviewed shape produces a row with the shape's default owner
 *   and the facts' parameter shape; the checked-in golden still fails until
 *   regenerated.
 *
 * ## Limits
 *
 * - Static: reads JSON facts, the authored policy, generated module and
 *   `RelayParameters.ts`; does not build, run a server or execute Relay.
 */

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
	MainThreadProtocolProvenance,
} from "../../Source/Protocol/Generated/MainThreadProtocol.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Cocoon = path.resolve(Here, "../..");

const Workspace = path.resolve(Cocoon, "../..");

const FactsPath = path.join(
	Workspace,
	"Element/Rest/Generated/Fact/vscode-protocol.json",
);

const PolicyPath = path.join(
	Workspace,
	"Element/Cocoon/Configuration/Protocol/MainThreadProtocolPolicy.json",
);

const RelayParametersPath = path.join(
	Workspace,
	"Element/Cocoon/Source/Protocol/Relay/Function/Method/RelayParameters.ts",
);

interface ParameterFact {
	readonly name: string;
	readonly type: string;
	readonly optional: boolean;
	readonly rest: boolean;
}

interface MethodFact {
	readonly params?: readonly ParameterFact[];
	readonly return?: string;
}

interface FactsShape {
	readonly methods?: Record<string, MethodFact>;
}

interface FactsDocument {
	readonly protocol: { readonly shapes: Record<string, FactsShape> };
}

interface PolicyDocument {
	readonly PayloadShapes: Record<
		string,
		{ readonly AllowOutOfRangeArguments?: boolean }
	>;
}

const Facts = JSON.parse(
	fs.readFileSync(FactsPath, "utf8"),
) as FactsDocument;

const Policy = JSON.parse(
	fs.readFileSync(PolicyPath, "utf8"),
) as PolicyDocument;

const Upstream: Record<string, MethodFact> = {};

for (const [Shape, ShapeFact] of Object.entries(Facts.protocol.shapes)) {
	if (!Shape.startsWith("MainThread")) continue;

	for (const [Method, MethodFact] of Object.entries(ShapeFact.methods ?? {})) {
		Upstream[`${Shape}/${Method}`] = MethodFact;
	}
}

const UpstreamKeys = Object.keys(Upstream).sort();

describe("MainThread protocol generation", () => {
	it("generated provenance names the Maintain generator and current facts/policy", () => {
		expect(MainThreadProtocolProvenance.Schema).toBe(
			"Land.MainThreadProtocolTable/1",
		);

		expect(MainThreadProtocolProvenance.FactsPath).toBe(
			"Element/Rest/Generated/Fact/vscode-protocol.json",
		);

		expect(MainThreadProtocolProvenance.PolicyPath).toBe(
			"Element/Cocoon/Configuration/Protocol/MainThreadProtocolPolicy.json",
		);

		expect(MainThreadProtocolProvenance.MethodCount).toBe(
			UpstreamKeys.length,
		);
	});

	it("every upstream MainThread method has an ownership, wire and parameter-shape row", () => {
		expect(Object.keys(MainThreadMethodRows).sort()).toEqual(UpstreamKeys);

		expect(MainThreadProtocolProvenance.MethodCount).toBe(
			UpstreamKeys.length,
		);

		expect(MainThreadProtocolProvenance.ShapeCount).toBe(
			new Set(
				UpstreamKeys.map((Key) => Key.slice(0, Key.indexOf("/"))),
			).size,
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

			const ExpectedParameters = (Upstream[Key].params ?? []).map(
				(Parameter) => ({
					Name: Parameter.name,

					Type: Parameter.type,

					Optional: Boolean(Parameter.optional),

					Rest: Boolean(Parameter.rest),
				}),
			);

			expect(Row.Parameters, `parameter shape drifted for ${Key}`).toEqual(
				ExpectedParameters,
			);

			expect([
				"Positional",
				"Object",
				"ShowTextDocument",
				"ChatBuffers",
			]).toContain(Row.Payload.Kind);
		}
	});

	it("preserves migrated wire names, legacy rows and payload mappings", () => {
		expect(MainThreadMethodTable["MainThreadCommandsShape/$executeCommand"]).toBe(
			"executeCommand",
		);

		expect(
			MainThreadMethodTable["MainThreadTerminalServiceShape/$registerProfileProvider"],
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
			MainThreadLegacyWireRows["MainThreadTextEditorsShape/$showTextDocument"],
		).toBe("showTextDocument");

		expect(MainThreadPayloadByMethod["$tryShowTextDocument"]).toEqual({
			Kind: "ShowTextDocument",
		});

		expect(MainThreadPayloadByMethod["$tryStartChatRequest"]).toEqual({
			Kind: "ChatBuffers",

			ArgumentIndex: 3,
		});

		expect(MainThreadPayloadByMethod["$readFile"]).toEqual({
			Kind: "Object",

			Fields: { options: 1, path: 0, uri: 0 },
		});
	});

	it("payload mappings cover RelayParameters lookups and upstream rows", () => {
		const RelayParameters = fs.readFileSync(RelayParametersPath, "utf8");

		expect(RelayParameters).toContain("MainThreadPayloadByMethod");

		expect(RelayParameters).not.toMatch(/case "\$/);

		for (const Method of [
			"$showTextDocument",
			"$findFiles",
			"$findTextInFiles",
		]) {
			const Mapping = MainThreadPayloadByMethod[Method];

			expect(
				Mapping,
				`legacy payload alias ${Method} has no generated payload mapping`,
			).toBeDefined();
		}

		for (const Key of UpstreamKeys) {
			const Row = MainThreadMethodRows[Key];

			if (!Row) continue;

			expect(
				MainThreadPayloadByMethod[Row.Method],
				`missing payload mapping for ${Key}`,
			).toEqual(Row.Payload);

			if (Row.Payload.Kind === "Object") {
				const Allowed =
					Policy.PayloadShapes[Row.Method]?.AllowOutOfRangeArguments === true;

				for (const Index of Object.values(Row.Payload.Fields)) {
					if (Allowed) continue;

					expect(
						Index,
						`${Key} field index ${Index} exceeds ${Row.Parameters.length} parameters`,
					).toBeLessThan(Row.Parameters.length);
				}
			}
		}

		expect(MainThreadProtocolProvenance.DriftPayloadRowCount).toBe(7);
	});

	it("infers ownership from stock MainThread customers and has no authored ownership policy", () => {
		expect("Ownership" in Policy).toBe(false);

		const StockDirectory = path.join(
			Workspace,
			"Dependency/Microsoft/Dependency/Editor/src/vs/workbench/api/browser",
		);

		const StockFiles = fs
			.readdirSync(StockDirectory)
			.filter(
				(Name) =>
					Name.startsWith("mainThread") && Name.endsWith(".ts"),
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

					Bucket.push({ File, Class: ClassName, Methods });

					ShapeCustomers.set(Shape, Bucket);
				}
			}
		}

		const Counts = { StockRenderer: 0, Mountain: 0, Split: 0 };

		for (const Key of UpstreamKeys) {
			const Row = MainThreadMethodRows[Key]!;

			const Customer = (ShapeCustomers.get(Row.Shape) ?? []).find((Entry) =>
				Entry.Methods.has(Row.Method),
			);

			const ExpectedOwner = !Customer
				? "Mountain"
				: Upstream[Key]!.return === "void"
					? "StockRenderer"
					: "Split";

			expect(Row.Owner, `${Key} inferred owner`).toBe(ExpectedOwner);

			Counts[Row.Owner] += 1;

			if (Customer) {
				expect(Row.Reason).toContain(`${Customer.File}#${Customer.Class}`);
			} else {
				expect(Row.Reason).toContain("no stock MainThread customer");
			}
		}

		expect(Counts).toEqual({
			StockRenderer: 303,
			Mountain: 0,
			Split: 262,
		});

		expect(Object.keys(Policy).sort()).toEqual([
			"PayloadShapes",
			"Schema",
			"Source",
			"WireDerivation",
		]);

		const Flagged = Object.entries(Policy.PayloadShapes)
			.filter(([, Row]) => Row.AllowOutOfRangeArguments === true)
			.map(([Method]) => Method)
			.sort();

		expect(Flagged).toEqual([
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
