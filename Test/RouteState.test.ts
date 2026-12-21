/**
 * # Cocoon/Test/RouteState.test.ts: RouteState ledger gate and gate receipt.
 *
 * @module Test/RouteState
 *
 * ## Contract
 *
 * - `RouteState ledger is valid and enforces the product boundary`: reads Water
 *   `Target/RouteState.json`; `schema` is `RouteState/0.0.1`; `states` lists
 *   match `surfaces[]` rows; `counts.total` and `counts.ProductTile` match the
 *   rows; a `ProductTile` row has `Product: true`, `Corroborated: true`,
 *   `Gate: true`, `From != "DriverCandidate"` and a `Corroboration` object with
 *   `Independent: true` and `Agree: true`; every other row has
 *   `Product: false`; `promotions` has one exact-key entry per `ProductTile`
 *   (`{Corroborated, From, Gate, Surface, To}`, `To: "ProductTile"`,
 *   `Corroborated`/`Gate` true, `From != "DriverCandidate"`).
 * - `all MainContext and Drive surfaces are ProductTile`: every `proxyOrder`
 *   `ExtHostRPC/<Shape>` surface (89) and every `DriveCalls` `ExtHostRPC/<Shape>`
 *   surface (3) has a `ProductTile` row (`Product: true`, `Gate: true`,
 *   `Corroborated: true`, `From != "DriverCandidate"`), so the surfaces are
 *   eligible for a Water Emit generated table.
 * - `all MainContext and Drive surfaces are classified in RouteState`: every
 *   `proxyOrder` `ExtHostRPC/<Shape>` surface (89) and every `DriveCalls`
 *   `ExtHostRPC/<Shape>` surface has a row whose `State` is one of `Observed`,
 *   `Classified`, `Corroborated`, `ProductTile`, `Gap` (never
 *   `DriverCandidate`; `Gap` rows are Water's route-gate to close); the 89 rows
 *   also carry a non-null `Policy`.
 * - `writes a deterministic MainContext receipt from gate output`: writes
 *   `Target/receipts/MainContext.json` (schema
 *   `CocoonMainContext/0.0.1`) with identifier/method counts and per-kind
 *   classification counts (`native` 6, `relay` 0, `upstream` 559, `discard`
 *   0) computed through `Classify`, the generated table summary (`digest`,
 *   `shapes`, `methods`, `relay`, `upstream`), MainContext row counts
 *   (`observed` = rows in `Observed`/`Corroborated`/`ProductTile`,
 *   `corroborated` = rows with `Corroborated: true`, `productTile` = rows in
 *   `ProductTile`, `policyRows`), the RouteState state counts (including
 *   `corroborationRows`/`corroborationCorroborated` when Water provides them),
 *   the observed MainThread call counts (`Harness/Events.json`: events,
 *   distinct pairs, shapes, per-kind methods), and a SHA-256 digest over the
 *   canonical payload; two writes are byte-identical. Also writes
 *   `Target/receipts/Corroboration.json` in Water's `Corroboration.json` row
 *   schema (`{Surface, Sources, Independent, Agree, Witness}`) for every
 *   observed MainThread shape (probe event + Protocol declaration evidence) as
 *   a Cocoon-plane artifact for a later Water `RouteState` promotion; it is
 *   never written into Water's `Target/`.
 * - `Water Target/Corroboration.json validates when present`: if Water's
 *   generated corroboration ledger exists in `Target/`, it is an array of rows
 *   with exact keys `{Surface, Sources, Independent, Agree, Witness}`, non-empty
 *   `Surface`/`Sources`/`Witness`, boolean `Independent`/`Agree`, unique
 *   surfaces, and its row count equals `RouteState.counts.corroborationRows`.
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

import {
	DIGEST,
	Find_Method,
	MAIN_CONTEXT_COUNT,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../Configuration/Generated/MainContext.js";
import { DriveCalls } from "../Source/Protocol/Drive.js";
import {
	Classify,
	NativeHandlers,
	SurfaceOf,
} from "../Source/Protocol/MainContext.js";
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
		expect(RouteState.schema).toBe("RouteState/0.0.1");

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

		const Promoted = Rows.filter((Row) => Row.State === "ProductTile");

		for (const Row of Promoted) {
			expect(Row.Corroboration, Row.Surface).not.toBeNull();

			expect(Row.Corroboration?.Independent, Row.Surface).toBe(true);

			expect(Row.Corroboration?.Agree, Row.Surface).toBe(true);
		}

		const Promotions = (RouteState.promotions ?? []) as any[];

		expect(Promotions.length).toBe(Promoted.length);

		expect(Promotions.map((Entry) => Entry.Surface).sort()).toEqual(
			Promoted.map((Row) => Row.Surface).sort(),
		);

		for (const Entry of Promotions) {
			expect(Object.keys(Entry).sort()).toEqual([
				"Corroborated",

				"From",

				"Gate",

				"Surface",

				"To",
			]);

			expect(Entry.To).toBe("ProductTile");

			expect(Entry.Corroborated).toBe(true);

			expect(Entry.Gate).toBe(true);

			expect(Entry.From).not.toBe("DriverCandidate");
		}
	});

	it("Water Target/Corroboration.json validates when present", () => {
		const File = path.join(Target, "Corroboration.json");

		if (!fs.existsSync(File)) {
			expect(RouteState.counts.corroborationRows ?? 0).toBe(0);

			return;
		}

		const Rows = JSON.parse(fs.readFileSync(File, "utf8"));

		expect(Array.isArray(Rows)).toBe(true);

		expect(Rows.length).toBe(RouteState.counts.corroborationRows);

		expect(new Set(Rows.map((Row: any) => Row.Surface)).size).toBe(
			Rows.length,
		);

		for (const Row of Rows as any[]) {
			expect(Object.keys(Row).sort()).toEqual([
				"Agree",

				"Independent",

				"Sources",

				"Surface",

				"Witness",
			]);

			expect(String(Row.Surface ?? "").trim().length).toBeGreaterThan(0);

			expect(Array.isArray(Row.Sources)).toBe(true);

			expect(Row.Sources.length).toBeGreaterThan(0);

			expect(typeof Row.Independent).toBe("boolean");

			expect(typeof Row.Agree).toBe("boolean");

			expect(String(Row.Witness ?? "").trim().length).toBeGreaterThan(0);
		}
	});

	it("all MainContext and Drive surfaces are ProductTile", () => {
		const Surfaces = [
			...Identifiers.map(SurfaceOf),

			...Array.from(
				new Set(DriveCalls.map(({ Shape }) => SurfaceOf(Shape))),
			),
		];

		expect(Surfaces).toHaveLength(92);

		for (const Surface of Surfaces) {
			const Row = Rows.get(Surface);

			expect(Row, Surface).toBeDefined();

			expect(Row.State, Surface).toBe("ProductTile");

			expect(Row.Product, Surface).toBe(true);

			expect(Row.Gate, Surface).toBe(true);

			expect(Row.Corroborated, Surface).toBe(true);

			expect(Row.From, Surface).not.toBe("DriverCandidate");
		}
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

	const NativeRelay = Object.keys(NativeHandlers).filter((Key) => {
		const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

		return (
			Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!.Kind === "Relay"
		);
	}).length;

	const NativeUpstream = Object.keys(NativeHandlers).length - NativeRelay;

	it("writes a deterministic MainContext receipt from gate output", () => {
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

		for (const Shape of Identifiers) {
			for (const Method of (Protocol.shapeMethods[Shape] ??
				[]) as string[]) {
				const Row = Classify(Shape, Method);

				Total += 1;

				Kinds[
					Row.Kind as "Discard" | "Native" | "Relay" | "Upstream"
				] += 1;
			}
		}

		const MainContextRows = Identifiers.map((Shape) =>
			Rows.get(SurfaceOf(Shape)),
		);

		const ObservedMethods = {
			Discard: 0,

			Native: 0,

			Relay: 0,

			Total: 0,

			Upstream: 0,
		};

		for (const Shape of Observed.Shapes) {
			for (const Method of (Protocol.shapeMethods[Shape] ??
				[]) as string[]) {
				ObservedMethods.Total += 1;

				const Kind = Classify(Shape, Method).Kind;

				ObservedMethods[Kind as keyof typeof ObservedMethods] += 1;
			}
		}

		const Payload = {
			counts: {
				corroborated: MainContextRows.filter(
					(Row) => Row?.Corroborated === true,
				).length,

				discard: Kinds["Discard"],

				identifiers: Identifiers.length,

				methods: Total,

				native: Kinds["Native"],

				observed: MainContextRows.filter((Row) =>
					["Observed", "Corroborated", "ProductTile"].includes(
						Row?.State,
					),
				).length,

				policyRows: MainContextRows.filter((Row) => Row?.Policy).length,

				productTile: MainContextRows.filter(
					(Row) => Row?.State === "ProductTile",
				).length,

				relay: Kinds["Relay"],

				upstream: Kinds["Upstream"],
			},

			generated: {
				digest: DIGEST,

				methods: METHOD_COUNT,

				relay: RELAY_COUNT,

				shapes: MAIN_CONTEXT_COUNT,

				upstream: UPSTREAM_COUNT,
			},

			observedCalls: {
				discardMethods: ObservedMethods.Discard,

				methodEvents: Observed.MethodEvents,

				methods: ObservedMethods.Total,

				nativeMethods: ObservedMethods.Native,

				pairs: Observed.Pairs.length,

				relayMethods: ObservedMethods.Relay,

				shapeEvents: Observed.ShapeEvents,

				shapes: Observed.Shapes.length,

				upstreamMethods: ObservedMethods.Upstream,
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

			schema: "CocoonMainContext/0.0.1",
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

		expect(Receipt.counts.relay).toBe(RELAY_COUNT - NativeRelay);

		expect(Receipt.counts.upstream).toBe(UPSTREAM_COUNT - NativeUpstream);

		expect(Receipt.counts.discard).toBe(0);

		expect(
			Receipt.counts.native +
				Receipt.counts.relay +
				Receipt.counts.upstream +
				Receipt.counts.discard,
		).toBe(565);

		expect(Receipt.generated).toEqual({
			digest: DIGEST,

			methods: METHOD_COUNT,

			relay: RELAY_COUNT,

			shapes: MAIN_CONTEXT_COUNT,

			upstream: UPSTREAM_COUNT,
		});

		expect(Receipt.counts.observed).toBe(89);

		expect(Receipt.counts.corroborated).toBe(89);

		expect(Receipt.counts.productTile).toBe(
			MainContextRows.filter((Row) => Row?.State === "ProductTile")
				.length,
		);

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

		expect(Receipt.observedCalls.nativeMethods).toBe(6);

		expect(Receipt.observedCalls.relayMethods).toBe(
			RELAY_COUNT - NativeRelay,
		);

		expect(Receipt.observedCalls.upstreamMethods).toBe(
			UPSTREAM_COUNT - NativeUpstream,
		);

		expect(Receipt.observedCalls.discardMethods).toBe(0);

		expect(
			Receipt.observedCalls.nativeMethods +
				Receipt.observedCalls.relayMethods +
				Receipt.observedCalls.upstreamMethods +
				Receipt.observedCalls.discardMethods,
		).toBe(Receipt.observedCalls.methods);
	});
});
