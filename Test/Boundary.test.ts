/**
 * # Cocoon/Test/Boundary.test.ts: product-plane boundary gate.
 *
 * @module Test/Boundary
 *
 * ## Contract
 *
 * - `Source and Configuration contain no research/driver artifact references`:
 *   after stripping `/* ... *\/` and `//` comments, no file under `Source/**` or
 *   `Configuration/**` mentions `Keys.json`, `Keys.rs`, `Research/`,
 *   `ResearchKeys`, `Policy.json`, `Schema.json`, `Dictionary.json`,
 *   `Protocol.json`, `Shortcuts.json`, `Classification.json` or
 *   `RouteState.json`.
 * - `no research keys or local classification ledger files`: none of
 *   `Keys.json`, `Keys.rs`, `Classification.json`, `RouteState.json` exists under
 *   `Source/**` or `Configuration/**`.
 * - `package.json declares no research, keys or Water dependency`: dependency
 *   and devDependency names exclude research/keys/water packages.
 * - `Protocol modules import only node:* or sibling Protocol modules`: every
 *   `from "..."` in `Source/Protocol/*.ts` is a `node:` builtin, a relative
 *   `./` sibling, or the generated contract
 *   `../../Configuration/Generated/MainContext.js` (consumed by
 *   `MainContext.ts` only), or the shared configuration contracts
 *   `../Configuration/{Route,Variants}.js` (`Relay.ts`, `Socket.ts`); `Main.ts` imports
 *   only `node:*`, `Protocol/*`, `Bridge/MainContext.js`, `Hooks/Debug.js`,
 *   `Configuration/Variants.js`, `Hooks/Telemetry.js`, `./Child.js`,
 *   `./Hosting.js`, `./Port.js`, `./Worker.js`, `./Stdio.js` or
 *   `Debug/Server.js`.
 * - `README declares the product plane and the boundary gates`: README carries
 *   `Plane: Product`, the `Cocoon-Bridge` standard name, and every gate
 *   file name (incl. `Test/RelayIntegration.test.ts` live HTTP/2 handshakes,
 *   `Test/RouteParity.test.ts` Vine/Mountain route parity and
 *   `Test/Latency.test.ts` latency budgets).
 * - `no unpromoted generated tree exists`: `Configuration/Generated/**` is
 *   empty, or every `ExtHostRPC/<Shape>` surface mentioned in it is listed in
 *   Water `RouteState.json` `states.ProductTile` with a non-empty `ProductTile`
 *   list (borrowed from the Mountain boundary gate); when
 *   `Configuration/Generated/MainContext.ts` exists it must export
 *   `MAIN_CONTEXT_ROWS`, `MAIN_CONTEXT_METHODS`, `MAIN_CONTEXT_COUNT`,
 *   `METHOD_COUNT`, `RELAY_COUNT`, `UPSTREAM_COUNT`, `DIGEST`, `Find_Shape` and
 *   `Find_Method` and mention all 89 `MainThread*Shape` identifiers (the
 *   generated-table contract in `COCOON-TILE-CONVENTION.md`).
 * - `no facade re-exports outside documented ESBuild barrels`: no non-comment
 *   `Source/**` file outside `Configuration/ESBuild/Bootstrap.ts` and
 *   `Configuration/ESBuild/Target.ts` uses `export * from` or
 *   `export { ... } from` (borrowed from the Mountain `pub use` facade check).
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Reads the repository tree at test time; it does not inspect compiled output
 *   under `Target/`.
 * - Comment stripping is lexical (`/* ... *\/` and whole-line `//`); an inline
 *   trailing `//` comment is not stripped.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Root = path.resolve(Here, "..");

const Forbidden = [
	"Keys.json",

	"Keys.rs",

	"Research/",

	"ResearchKeys",

	"Policy.json",

	"Schema.json",

	"Dictionary.json",

	"Protocol.json",

	"Shortcuts.json",

	"Classification.json",

	"RouteState.json",
];

const ForbiddenFiles = [
	"Keys.json",

	"Keys.rs",

	"Classification.json",

	"RouteState.json",
];

const Gates = [
	"Test/MainContext.test.ts",

	"Test/InitData.test.ts",

	"Test/Handshake.test.ts",

	"Test/Socket.test.ts",

	"Test/Relay.test.ts",

	"Test/RelayIntegration.test.ts",

	"Test/RouteParity.test.ts",

	"Test/Latency.test.ts",

	"Test/Variants.test.ts",

	"Test/Boundary.test.ts",

	"Test/RouteState.test.ts",

	"Test/Observed.test.ts",

	"Test/Tiles.test.ts",

	"Test/Runtime.test.ts",

	"Test/ESBuildConfig.test.ts",
];

function Walk(Dir: string, Extensions: string[]): string[] {
	if (!fs.existsSync(Dir)) return [];

	const Out: string[] = [];

	for (const Entry of fs.readdirSync(Dir, { withFileTypes: true })) {
		if (Entry.name === "node_modules" || Entry.name === "Target") continue;

		const Full = path.join(Dir, Entry.name);

		if (Entry.isDirectory()) {
			Out.push(...Walk(Full, Extensions));
		} else if (
			Extensions.some((Extension) => Entry.name.endsWith(Extension))
		) {
			Out.push(Full);
		}
	}

	return Out;
}

function Strip(Text: string): string {
	return Text.replace(/\/\*[\s\S]*?\*\//g, "").replace(
		/^\s*\/\/.*$/gm,

		"",
	);
}

function Relative(File: string): string {
	return path.relative(Root, File);
}

describe("Cocoon product-plane boundary", () => {
	it("Source and Configuration contain no research/driver artifact references", () => {
		const Files = [
			...Walk(path.join(Root, "Source"), [".ts", ".js"]),

			...Walk(path.join(Root, "Configuration"), [".ts", ".js"]),
		];

		expect(Files.length).toBeGreaterThan(0);

		const Hits: string[] = [];

		for (const File of Files) {
			const Code = Strip(fs.readFileSync(File, "utf8"));

			for (const Token of Forbidden) {
				if (Code.includes(Token)) {
					Hits.push(`${Relative(File)}:${Token}`);
				}
			}
		}

		expect(Hits).toEqual([]);
	});

	it("no research keys or local classification ledger files", () => {
		const Files = [
			...Walk(path.join(Root, "Source"), [""]),

			...Walk(path.join(Root, "Configuration"), [""]),
		];

		const Found = Files.filter((File) =>
			ForbiddenFiles.includes(path.basename(File)),
		);

		expect(Found.map(Relative)).toEqual([]);
	});

	it("package.json declares no research, keys or Water dependency", () => {
		const Manifest = JSON.parse(
			fs.readFileSync(path.join(Root, "package.json"), "utf8"),
		) as {
			dependencies?: Record<string, string>;

			devDependencies?: Record<string, string>;
		};

		expect(
			Manifest.dependencies?.["@codeeditorland/cocoon"],
		).toBeUndefined();

		expect(Manifest.dependencies?.["@codeeditorland/rest"]).toBeDefined();

		const Names = [
			...Object.keys(Manifest.dependencies ?? {}),

			...Object.keys(Manifest.devDependencies ?? {}),
		];

		const Bad = Names.filter((Name) =>
			/(^|[/-])(research|keys|water)([/-]|$)|ResearchKeys/i.test(Name),
		);

		expect(Bad).toEqual([]);
	});

	it("Protocol modules import only node:* or sibling Protocol modules", () => {
		const Modules = Walk(path.join(Root, "Source", "Protocol"), [".ts"]);

		expect(Modules.length).toBeGreaterThanOrEqual(6);

		const Import = /from\s+"([^"]+)"/g;

		const Hits: string[] = [];

		for (const File of Modules) {
			const Text = fs.readFileSync(File, "utf8");

			for (const Match of Text.matchAll(Import)) {
				const Target = Match[1]!;

				if (
					Target.startsWith("node:") ||
					Target.startsWith("./") ||
					Target === "../../Configuration/Generated/MainContext.js" ||
					Target === "../Configuration/Route.js" ||
					Target === "../Configuration/Variants.js"
				) {
					continue;
				}

				Hits.push(`${Relative(File)}:${Target}`);
			}
		}

		expect(Hits).toEqual([]);

		const Main = path.join(
			Root,
			"Source",
			"Bootstrap",
			"Implementation",
			"Cocoon",
			"Main.ts",
		);

		const MainHits: string[] = [];

		for (const Match of fs.readFileSync(Main, "utf8").matchAll(Import)) {
			const Target = Match[1]!;

			if (
				Target.startsWith("node:") ||
				Target.startsWith("../../../Protocol/") ||
				Target === "../../../Bridge/MainContext.js" ||
				Target === "../../../Hooks/Debug.js" ||
				Target === "../../../Configuration/Variants.js" ||
				Target === "../../../Hooks/Telemetry.js" ||
				Target === "./Child.js" ||
				Target === "./Hosting.js" ||
				Target === "./Port.js" ||
				Target === "./Worker.js" ||
				Target === "./Stdio.js" ||
				Target === "../../../Debug/Server.js"
			) {
				continue;
			}

			MainHits.push(Target);
		}

		expect(MainHits).toEqual([]);
	});

	it("no unpromoted generated tree exists", () => {
		const Generated = path.join(Root, "Configuration", "Generated");

		const Files = Walk(Generated, [""]);

		if (Files.length === 0) return;

		const RouteStatePath = [
			path.join(Root, "Target", "RouteState.json"),

			path.resolve(Root, "..", "Water", "Target", "RouteState.json"),

			path.resolve(
				Root,
				"..",
				"..",
				"Element",
				"Water",
				"Target",
				"RouteState.json",
			),
		].find((Each) => fs.existsSync(Each));

		expect(
			RouteStatePath,
			"generated tree requires Water RouteState.json",
		).toBeDefined();

		const RouteState = JSON.parse(fs.readFileSync(RouteStatePath!, "utf8"));

		const ProductTile = new Set<string>(
			RouteState.states?.ProductTile ?? [],
		);

		expect(ProductTile.size).toBeGreaterThan(0);

		const Surfaces = new Set<string>();

		for (const File of Files) {
			const Text = fs.readFileSync(File, "utf8");

			for (const Match of Text.matchAll(
				/ExtHostRPC\/[A-Za-z0-9]+Shape[0-9]*/g,
			)) {
				Surfaces.add(Match[0]);
			}
		}

		const Unpromoted = Array.from(Surfaces).filter(
			(Each) => !ProductTile.has(Each),
		);

		expect(Unpromoted).toEqual([]);

		const MainContext = path.join(Generated, "MainContext.ts");

		if (fs.existsSync(MainContext)) {
			const Text = fs.readFileSync(MainContext, "utf8");

			for (const Marker of [
				"export const MAIN_CONTEXT_ROWS",

				"export const MAIN_CONTEXT_METHODS",

				"export const MAIN_CONTEXT_COUNT",

				"export const METHOD_COUNT",

				"export const RELAY_COUNT",

				"export const UPSTREAM_COUNT",

				"export const DIGEST",

				"export function Find_Shape",

				"export function Find_Method",
			]) {
				expect(Text, Marker).toContain(Marker);
			}

			const Shapes = new Set(
				Array.from(
					Text.matchAll(
						/ExtHostRPC\/(MainThread[A-Za-z0-9]+Shape[0-9]*)/g,
					),
				).map((Match) => Match[1]),
			);

			expect(Shapes.size).toBe(89);
		}
	});

	it("no facade re-exports outside documented ESBuild barrels", () => {
		const Allowed = new Set<string>([
			"Source/Configuration/ESBuild/Bootstrap.ts",

			"Source/Configuration/ESBuild/Target.ts",
		]);

		const Files = Walk(path.join(Root, "Source"), [".ts"]);

		const Pattern = /export\s+(\*|\{[^}]*\})\s+from\s+["'][^"']+["']/g;

		const Hits: string[] = [];

		for (const File of Files) {
			const RelativePath = Relative(File);

			if (Allowed.has(RelativePath)) continue;

			const Code = Strip(fs.readFileSync(File, "utf8"));

			for (const Match of Code.matchAll(Pattern)) {
				Hits.push(`${RelativePath}:${Match[0]}`);
			}
		}

		expect(Hits).toEqual([]);
	});

	it("README declares the product plane and the boundary gates", () => {
		const Readme = fs.readFileSync(path.join(Root, "README.md"), "utf8");

		expect(Readme).toContain("Plane: Product");

		expect(Readme).toContain("Cocoon-Bridge");

		for (const Gate of Gates) {
			expect(Readme, Gate).toContain(path.basename(Gate));
		}
	});
});