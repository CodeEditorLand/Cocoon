/**
 * # Cocoon/Test/MainContext.test.ts: MainContext boundary gate.
 *
 * @module Test/MainContext
 *
 * ## Contract
 *
 * - `classifies every MainContext identifier and method`: reads Water
 *   `Target/Protocol.json` (`proxyOrder` 89 identifiers, `shapeMethods` 565 `$`
 *   methods), asserts every method resolves to `Native` or `Discard` through
 *   `Classify`, every `Discard` carries a non-empty reason, and the native count
 *   equals the six `NativeHandlers` entries.
 * - `native handlers are declared protocol methods`: every `NativeHandlers` key
 *   parses as `ExtHostRPC/<Shape>/$method`, the shape is in `proxyOrder`, and
 *   the method is in `shapeMethods[Shape]` (no invented names).
 * - `every MainContext surface is partitioned in the Water route ledger`: reads
 *   Water `Target/Coverage.json`; all 89 `ExtHostRPC/<Shape>` surfaces are
 *   `route.declared`, appear in exactly one of `observed`, `policySkipped`,
 *   `unobservable`, `control`, `gap`, none is in `route.gap`, and
 *   `route.policyMissing` contains none of them (`gap` closure is Water's route
 *   gate).
 * - `every MainContext surface has a Water Policy row with evidence`: reads
 *   Water `Target/Policy.json`; all 89 `ExtHostRPC/MainThread*Shape` surfaces
 *   have a row with non-empty `Reason`, `Witness` and `Evidence`.
 * - `RegisterMainContext records native and discard calls`: registers all 89
 *   identifiers against a fake RPC and invokes all 565 methods; every call is
 *   counted in the ledger, native replies match, and an unimplemented method
 *   answers `undefined` with its `Discard` reason recorded.
 * - `Drive calls only declared ExtHostContext methods`: the four hand-written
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
 *   `ProductTile` promotions (`RouteState.json` is not read yet).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { DriveCalls } from "../Source/Protocol/Drive.js";
import {
	Classify,
	NativeHandlers,
	NewLedger,
	RegisterMainContext,
	Snapshot,
	SurfaceOf,
} from "../Source/Protocol/MainContext.js";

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
		if (fs.existsSync(path.join(Candidate, "Protocol.json"))) {
			return Candidate;
		}
	}

	throw new Error(
		`Water ledger missing: expected Protocol.json under ${Candidates.join(", ")}; set WATER_TARGET`,
	);
}

const Target = WaterTarget();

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

function Methods(Shape: string): string[] {
	return (Protocol.shapeMethods[Shape] ?? []) as string[];
}

describe("MainContext boundary", () => {
	it("classifies every MainContext identifier and method", () => {
		expect(Identifiers).toHaveLength(89);

		let Total = 0;

		let Native = 0;

		const Discards: string[] = [];

		for (const Shape of Identifiers) {
			for (const Method of Methods(Shape)) {
				const Row = Classify(Shape, Method);

				expect(Row.Surface).toBe(SurfaceOf(Shape));

				expect(Row.Method).toBe(Method);

				Total += 1;

				if (Row.Kind === "Native") {
					Native += 1;
				} else {
					expect(Row.Kind).toBe("Discard");

					expect(Row.Reason.length).toBeGreaterThan(0);

					Discards.push(`${Row.Surface}/${Method}`);
				}
			}
		}

		expect(Total).toBe(565);

		expect(Native).toBe(Object.keys(NativeHandlers).length);

		expect(Native).toBe(6);

		expect(Discards).toHaveLength(Total - Native);

		expect(new Set(Discards).size).toBe(Discards.length);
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

			expect(Classify(Shape, Method).Kind).toBe("Native");
		}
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

		const Gaps = (Coverage.route.gap as string[]).filter((Each) =>
			Surfaces.includes(Each),
		);

		expect(Gaps).toEqual([]);

		const Unpolicied = (Coverage.route.policyMissing as string[]).filter(
			(Each) => Surfaces.includes(Each),
		);

		expect(Unpolicied).toEqual([]);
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

	it("RegisterMainContext records native and discard calls", async () => {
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

		expect(Ledger.Native + Ledger.Discard).toBe(565);

		expect(Ledger.Native).toBe(6);

		expect(Ledger.Discard).toBe(565 - 6);

		expect(Object.keys(Ledger.Reasons)).toHaveLength(565 - 6);

		for (const Reason of Object.values(Ledger.Reasons)) {
			expect(Reason).toContain(
				"Cocoon:MainContext:UnimplementedBootstrap:",
			);
		}

		const Commands = Registered.get("MainThreadCommandsShape");

		await expect(Commands.$getCommands()).resolves.toEqual([]);

		const Window = Registered.get("MainThreadWindowShape");

		await expect(Window.$getInitialState()).resolves.toEqual({
			isActive: true,
			isFocused: true,
		});

		const Theming = Registered.get("MainThreadThemingShape");

		await expect(Theming.$unimplemented()).resolves.toBeUndefined();

		expect(
			Ledger.Reasons["ExtHostRPC/MainThreadThemingShape/$unimplemented"],
		).toContain("UnimplementedBootstrap");

		expect(Snapshot(Ledger)["Discard"]).toBe(Ledger.Discard);
	});

	it("Drive calls only declared ExtHostContext methods", () => {
		expect(DriveCalls).toHaveLength(4);

		for (const { Shape, Method } of DriveCalls) {
			expect(Methods(Shape), `${Shape}/${Method}`).toContain(Method);
		}
	});
});
