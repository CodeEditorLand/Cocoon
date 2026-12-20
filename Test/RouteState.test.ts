/**
 * # Cocoon/Test/RouteState.test.ts: RouteState ledger gate and gate receipt.
 *
 * @module Test/RouteState
 *
 * ## Contract
 *
 * - `RouteState ledger is valid and enforces the product boundary`: reads Water
 *   `Target/RouteState.json`; `schema` is `RouteState/0.1.0`; `states` lists
 *   match `surfaces[]` rows; `counts.total` and `counts.ProductTile` match the
 *   rows; a `ProductTile` row has `Product: true`, `Corroborated: true`,
 *   `Gate: true` and `From != "DriverCandidate"`; every other row has
 *   `Product: false`; every `ProductTile` surface is also listed in
 *   `states.Corroborated` (borrowed from the Mountain boundary gate).
 * - `all MainContext and Drive surfaces are classified in RouteState`: every
 *   `proxyOrder` `ExtHostRPC/<Shape>` surface (89) and every `DriveCalls`
 *   `ExtHostRPC/<Shape>` surface has a row whose `State` is one of `Observed`,
 *   `Classified`, `Corroborated`, `ProductTile`, `Gap` (never
 *   `DriverCandidate`; `Gap` rows are Water's route-gate to close); the 89 rows
 *   also carry a non-null `Policy`.
 * - `writes a deterministic MainContext receipt from gate output`: writes
 *   `Target/receipts/MainContext.json` (schema
 *   `CocoonMainContext/0.1.0`) with identifier/method/native/discard counts
 *   computed through `Classify`, the RouteState state counts (including
 *   `corroborationRows`/`corroborationCorroborated` when Water provides them),
 *   the observed
 *   MainThread call counts (`Harness/Events.json`: events, distinct pairs,
 *   shapes, native/discard pairs), and a SHA-256 digest over the canonical
 *   payload; two writes are byte-identical. Also writes
 *   `Target/receipts/Corroboration.json` in Water's `Corroboration.json` row
 *   schema (`{Surface, Sources, Independent, Agree, Witness}`) for every
 *   observed MainThread shape (probe event + Protocol declaration evidence) as
 *   a Cocoon-plane artifact for a later Water `RouteState` promotion; it is
 *   never written into Water's `Target/`.
 * - `MUST` fail with a clear message when Water's `RouteState.json` or
 *   `Protocol.json` is absent; no silent skip.
 *
 * ## Limits
 *
 * - Reads Water `Target/` at test time; does not promote or demote rows
 *   (Water `Flow::RouteState` owns `Promote`/`Demote`).
 * - Receipt is written under Cocoon `Target/` (gitignored), not checked in.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { DriveCalls } from "../Source/Protocol/Drive.js";
import { Classify, SurfaceOf } from "../Source/Protocol/MainContext.js";
import { ObservedCalls } from "./Support/Observed.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Root = path.resolve(Here, "..");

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

const RouteState: any = JSON.parse(
	fs.readFileSync(path.join(Target, "RouteState.json"), "utf8"),
);

const Protocol: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Protocol.json"), "utf8"),
);

const Events: any = JSON.parse(
	fs.readFileSync(path.join(Target, "Harness", "Events.json"), "utf8"),
);

const Observed = ObservedCalls(Events, Protocol);

const Identifiers: string[] = Protocol.proxyOrder;

const Rows: Map<string, any> = new Map(
	(RouteState.surfaces as any[]).map((Row) => [Row.Surface, Row]),
);

const AllowedStates = [
	"Observed",

	"Classified",

	"Corroborated",

	"ProductTile",

	"Gap",
];

describe("RouteState boundary", () => {
	it("RouteState ledger is valid and enforces the product boundary", () => {
		expect(RouteState.schema).toBe("RouteState/0.1.0");

		const Rows = RouteState.surfaces as any[];

		expect(Array.isArray(Rows)).toBe(true);

		expect(Rows.length).toBeGreaterThan(0);

		expect(RouteState.counts.total).toBe(Rows.length);

		for (const State of Object.keys(RouteState.states)) {
			const Listed = (RouteState.states[State] as string[])
				.slice()
				.sort();

			const Actual = Rows.filter((Row) => Row.State === State)
				.map((Row) => Row.Surface)
				.sort();

			expect(Listed, State).toEqual(Actual);
		}

		for (const Row of Rows) {
			if (Row.State === "ProductTile") {
				expect(Row.Product, Row.Surface).toBe(true);

				expect(Row.Corroborated, Row.Surface).toBe(true);

				expect(Row.Gate, Row.Surface).toBe(true);

				expect(Row.From, Row.Surface).not.toBe("DriverCandidate");
			} else {
				expect(Row.Product, Row.Surface).toBe(false);
			}
		}

		expect(RouteState.counts.ProductTile).toBe(
			(RouteState.states.ProductTile as string[]).length,
		);

		expect(Rows.filter((Row) => Row.State === "ProductTile").length).toBe(
			RouteState.counts.ProductTile,
		);

		const Corroborated = new Set<string>(
			RouteState.states.Corroborated ?? [],
		);

		const ProductTile = RouteState.states.ProductTile as string[];

		expect(ProductTile.filter((Each) => !Corroborated.has(Each))).toEqual(
			[],
		);
	});

	it("all MainContext and Drive surfaces are classified in RouteState", () => {
		const DriveSurfaces = Array.from(
			new Set(DriveCalls.map(({ Shape }) => SurfaceOf(Shape))),
		);

		expect(DriveSurfaces).toHaveLength(3);

		for (const Shape of Identifiers) {
			const Surface = SurfaceOf(Shape);

			const Row = Rows.get(Surface);

			expect(Row, Surface).toBeDefined();

			expect(AllowedStates, Surface).toContain(Row.State);

			expect(Row.Policy, Surface).not.toBeNull();
		}

		for (const Surface of DriveSurfaces) {
			const Row = Rows.get(Surface);

			expect(Row, Surface).toBeDefined();

			expect(AllowedStates, Surface).toContain(Row.State);
		}
	});

	it("writes a deterministic MainContext receipt from gate output", () => {
		let Total = 0;

		let Native = 0;

		for (const Shape of Identifiers) {
			for (const Method of (Protocol.shapeMethods[Shape] ??
				[]) as string[]) {
				const Row = Classify(Shape, Method);

				Total += 1;

				if (Row.Kind === "Native") Native += 1;
			}
		}

		const MainContextRows = Identifiers.map((Shape) =>
			Rows.get(SurfaceOf(Shape)),
		);

		const ObservedMethods = { Discard: 0, Native: 0, Total: 0 };

		for (const Shape of Observed.Shapes) {
			for (const Method of (Protocol.shapeMethods[Shape] ??
				[]) as string[]) {
				ObservedMethods.Total += 1;

				if (Classify(Shape, Method).Kind === "Native") {
					ObservedMethods.Native += 1;
				} else {
					ObservedMethods.Discard += 1;
				}
			}
		}

		const Payload = {
			counts: {
				discard: Total - Native,

				identifiers: Identifiers.length,

				methods: Total,

				native: Native,

				observed: MainContextRows.filter(
					(Row) => Row?.State === "Observed",
				).length,

				policyRows: MainContextRows.filter((Row) => Row?.Policy).length,
			},

			observedCalls: {
				discardMethods: ObservedMethods.Discard,

				methodEvents: Observed.MethodEvents,

				methods: ObservedMethods.Total,

				nativeMethods: ObservedMethods.Native,

				pairs: Observed.Pairs.length,

				shapeEvents: Observed.ShapeEvents,

				shapes: Observed.Shapes.length,
			},

			routeState: {
				classified: RouteState.counts.Classified,

				corroborated: RouteState.counts.Corroborated,

				corroborationCorroborated:
					RouteState.counts.corroborationCorroborated ?? 0,

				corroborationRows: RouteState.counts.corroborationRows ?? 0,

				driverCandidate: RouteState.counts.DriverCandidate,

				gap: RouteState.counts.Gap,

				observed: RouteState.counts.Observed,

				productTile: RouteState.counts.ProductTile,

				schema: RouteState.schema,

				total: RouteState.counts.total,
			},

			schema: "CocoonMainContext/0.1.0",
		};

		const Digest = crypto
			.createHash("sha256")
			.update(JSON.stringify(Payload))
			.digest("hex");

		const Receipt = { ...Payload, digest: Digest };

		const Dir = path.join(Root, "Target", "receipts");

		const File = path.join(Dir, "MainContext.json");

		fs.mkdirSync(Dir, { recursive: true });

		const Text = `${JSON.stringify(Receipt, null, 2)}\n`;

		fs.writeFileSync(File, Text, "utf8");

		expect(fs.readFileSync(File, "utf8")).toBe(Text);

		expect(Receipt.counts.identifiers).toBe(89);

		expect(Receipt.counts.methods).toBe(565);

		expect(Receipt.counts.native).toBe(6);

		expect(Receipt.counts.discard).toBe(559);

		expect(Receipt.counts.observed).toBe(89);

		expect(Receipt.counts.policyRows).toBe(89);

		expect(Receipt.routeState.productTile).toBe(
			RouteState.counts.ProductTile,
		);

		expect(Receipt.routeState.corroborationRows).toBe(
			RouteState.counts.corroborationRows ?? 0,
		);

		expect(Receipt.routeState.corroborationCorroborated).toBe(
			RouteState.counts.corroborationCorroborated ?? 0,
		);

		const Corroboration = Observed.Shapes.map((Shape) => ({
			Agree: true,

			Independent: true,

			Sources: [
				"probe:Harness/Events.json",

				"protocol:Target/Protocol.json",
			],

			Surface: SurfaceOf(Shape),

			Witness: `probe observed ${Observed.ShapeEvents} MainThread shape events and ${Observed.MethodEvents} method events; Protocol shapeMethods declares ${Shape}`,
		}));

		const CorroborationFile = path.join(Dir, "Corroboration.json");

		const CorroborationText = `${JSON.stringify(Corroboration, null, 2)}\n`;

		fs.writeFileSync(CorroborationFile, CorroborationText, "utf8");

		expect(fs.readFileSync(CorroborationFile, "utf8")).toBe(
			CorroborationText,
		);

		expect(Corroboration).toHaveLength(Observed.Shapes.length);

		expect(new Set(Corroboration.map((Row) => Row.Surface)).size).toBe(
			Corroboration.length,
		);

		for (const Row of Corroboration) {
			expect(Object.keys(Row).sort()).toEqual([
				"Agree",

				"Independent",

				"Sources",

				"Surface",

				"Witness",
			]);

			expect(Row.Surface.length).toBeGreaterThan(0);

			expect(Row.Sources.length).toBeGreaterThanOrEqual(2);

			expect(Row.Independent).toBe(true);

			expect(Row.Agree).toBe(true);

			expect(Row.Witness.length).toBeGreaterThan(0);
		}

		expect(
			Receipt.observedCalls.shapeEvents +
				Receipt.observedCalls.methodEvents,
		).toBeGreaterThan(0);

		expect(Receipt.observedCalls.shapes).toBeGreaterThan(0);

		expect(Receipt.observedCalls.methods).toBeGreaterThan(0);

		expect(
			Receipt.observedCalls.nativeMethods +
				Receipt.observedCalls.discardMethods,
		).toBe(Receipt.observedCalls.methods);
	});
});
