/**
 * # Cocoon/Test/Observed.test.ts: observed MainThread call gate.
 *
 * @module Test/Observed
 *
 * ## Contract
 *
 * - `observed MainThread shapes and methods are classified`: reads Water
 *   `Target/Harness/Events.json` through `Test/Support/Observed`; every
 *   observed MainThread shape is a declared `proxyOrder` identifier, every
 *   method of an observed shape is in `shapeMethods[Shape]` and resolves
 *   through `Classify` to `Native` or `Discard` with a non-empty reason, and
 *   every method-level pair observed (`ExtHostRPC/<Shape>/$method`) is a
 *   declared method of an observed shape; no observed call is dropped.
 * - `observed shapes are Observed in RouteState with Policy`: every observed
 *   shape has a `RouteState.json` row in `Observed`/`Classified`/
 *   `Corroborated`/`ProductTile` and a non-null `Policy`.
 * - `MUST` fail when no MainThread observation exists or an observed shape is
 *   not a declared `MainContext` identifier; no silent skip.
 *
 * ## Limits
 *
 * - Counts are reported in the `Target/receipts/MainContext.json` receipt; this
 *   gate asserts invariants, not fixed event counts.
 * - Reads `events[].Port` only, not `Stack` duplicates.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { Classify, SurfaceOf } from "../Source/Protocol/MainContext.js";
import { ObservedCalls } from "./Support/Observed.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

function WaterTarget(): string {
	const Candidates = [
		process.env["WATER_TARGET"],

		path.resolve(Here, "../../Water/Target"),

		path.resolve(Here, "../../../Element/Water/Target"),
	].filter(
		(Each): Each is string => typeof Each === "string" && Each.length > 0,
	);

	for (const Candidate of Candidates) {
		if (
			fs.existsSync(path.join(Candidate, "RouteState.json")) &&
			fs.existsSync(path.join(Candidate, "Harness", "Events.json"))
		) {
			return Candidate;
		}
	}

	throw new Error(
		`Water ledger missing: expected RouteState.json and Harness/Events.json under ${Candidates.join(", ")}; set WATER_TARGET`,
	);
}

const Target = WaterTarget();

const Protocol: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Protocol.json"), "utf8"),
);

const RouteState: any = JSON.parse(
	fs.readFileSync(path.join(Target, "RouteState.json"), "utf8"),
);

const Events: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Harness", "Events.json"), "utf8"),
);

const Observed = ObservedCalls(Events, Protocol);

const Rows: Map<string, any> = new Map(
	(RouteState.surfaces as any[]).map((Row) => [Row.Surface, Row]),
);

const Identifiers = new Set<string>(Protocol.proxyOrder as string[]);

describe("Observed MainThread gate", () => {
	it("observed MainThread shapes and methods are classified", () => {
		expect(Observed.Shapes.length).toBeGreaterThan(0);

		expect(Observed.ShapeEvents + Observed.MethodEvents).toBeGreaterThan(0);

		const UnknownShapes: string[] = [];

		const BadMethods: string[] = [];

		const Unclassified: string[] = [];

		let Native = 0;

		let Discard = 0;

		for (const Shape of Observed.Shapes) {
			if (!Identifiers.has(Shape)) {
				UnknownShapes.push(Shape);

				continue;
			}

			for (const Method of (Protocol.shapeMethods[Shape] ??
				[]) as string[]) {
				const Row = Classify(Shape, Method);

				if (Row.Kind === "Native") {
					Native += 1;
				} else if (Row.Kind === "Discard" && Row.Reason.length > 0) {
					Discard += 1;
				} else {
					Unclassified.push(`${Shape}/${Method}`);
				}
			}
		}

		for (const [Shape, Method] of Observed.Pairs) {
			if (
				!((Protocol.shapeMethods[Shape] ?? []) as string[]).includes(
					Method,
				)
			) {
				BadMethods.push(`${Shape}/${Method}`);
			}
		}

		expect(UnknownShapes).toEqual([]);

		expect(BadMethods).toEqual([]);

		expect(Unclassified).toEqual([]);

		expect(Native + Discard).toBeGreaterThan(0);
	});

	it("proxy identifier aliases resolve to declared shapes", () => {
		const Result = ObservedCalls(
			{
				events: [
					{
						Port: "ExtHostRPC/MainThreadChatSkills/$getTools",
					},

					{
						Port: "ExtHostRPC/MainThreadChatAgents2/$registerAgent",
					},

					{
						Port: "ExtHostRPC/MainThreadNotebookDocumentsShape/$tryOpenNotebook",
					},
				],
			},

			Protocol,
		);

		expect(Result.Pairs).toEqual([
			["MainThreadChatAgentsShape2", "$registerAgent"],

			["MainThreadLanguageModelToolsShape", "$getTools"],

			["MainThreadNotebookDocumentsShape", "$tryOpenNotebook"],
		]);

		expect(Result.MethodEvents).toBe(3);

		expect(Result.Shapes).toEqual([
			"MainThreadChatAgentsShape2",

			"MainThreadLanguageModelToolsShape",

			"MainThreadNotebookDocumentsShape",
		]);
	});

	it("observed shapes are Observed in RouteState with Policy", () => {
		for (const Shape of Observed.Shapes) {
			const Surface = SurfaceOf(Shape);

			const Row = Rows.get(Surface);

			expect(Row, Surface).toBeDefined();

			expect(
				["Observed", "Classified", "Corroborated", "ProductTile"],

				Surface,
			).toContain(Row.State);

			expect(Row.Policy, Surface).not.toBeNull();
		}
	});
});
