/**
 * # Cocoon/Source/Protocol/Tiles.ts: Cocoon tile rows and InitData defaults.
 *
 * @module Protocol/Tiles
 *
 * ## Contract
 *
 * - `Kind`: `"Native" | "Relay" | "Discard" | "Upstream"` (product intent; the
 *   generated `Configuration/Generated/MainContext.ts` table is the Water-owned
 *   authority for the classification, every declared method is `Relay` by
 *   default and `Upstream` is reserved, and `NativeHandlers` is Cocoon's
 *   authored `Native` override).
 * - `Tile`: `{ ID, Surface, Method, Kind, Evidence }`; `ID` is
 *   `Cocoon/<Surface>/$<Method>`, `Surface` is a Water `ExtHostRPC/<Shape>`
 *   surface, `Method` is a `$` method, and `Evidence` is a non-empty witness.
 * - `CocoonTiles`: the 5 `DriveCalls` rows + 1 `DeltaCalls` row (`Relay` into
 *   the hosted extension host) plus the 6 `NativeHandlers` rows (`Native`
 *   bootstrap replies) = 12 rows; no duplicates.
 * - Registry API (borrowed from the Mountain tile convention): `Known(Surface,
 *   Method) -> boolean`, `Handle(Surface, Method) -> Tile | undefined`,
 *   `Evidence_Of(Tile) -> string`, `Evidence_Errors() -> string[]` (rows with
 *   empty evidence) and `Path_Errors() -> string[]` (malformed/duplicate IDs);
 *   both error lists are empty for a valid table.
 * - `ReasonRules`: the non-native `Classify` reason prefixes (`Relay`,
 *   `RelayFailed`, `RelayPassthrough`, `Upstream`, `Discard`, `Unknown`)
 *   recorded in the `MainContext` ledger (covered by
 *   `Test/MainContext.test.ts`, not enumerated here).
 * - `InitDataDefaults`: explicit `InitData` defaults with a reason each
 *   (`autoStart`, `uiKind`, `workspace`, `remote.isRemote`, `logLevel`,
 *   `version`, `commit`, `quality`, `appName`, telemetry seeds).
 * - `MUST` keep `ID` unique and every `Surface`/`Method` a declared Water
 *   protocol method; `Test/Tiles.test.ts` proves it.
 *
 * ## Limits
 *
 * - Does not enumerate the generated `Relay` method rows (`Upstream` is
 *   reserved); they live in `Configuration/Generated/MainContext.ts` and are
 *   gated by `Test/MainContext.test.ts`.
 * - `InitDataDefaults` is a documented projection, not a runtime transform;
 *   `Protocol/InitData.ts` applies the defaults.
 */

import { DeltaCalls, DriveCalls } from "./Drive.js";

import { NativeHandlers } from "./MainContext.js";

/** Product-intent classification kind. */
export type Kind = "Native" | "Relay" | "Discard" | "Upstream";

/** One Cocoon tile row. */
export interface Tile {

	readonly ID: string;

	readonly Surface: string;

	readonly Method: string;

	readonly Kind: Kind;

	readonly Evidence: string;
}

/** Native `MainContext` tile rows, derived from `NativeHandlers` keys. */
const NativeTiles: Tile[] = Object.keys(NativeHandlers)
	.sort()
	.map((Key) => {
		const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

		const Surface = `ExtHostRPC/${Match[1]!}`;

		const Method = Match[2]!;

		return {
			Evidence: `NativeHandlers:${Surface}/${Method}`,

			ID: `Cocoon/${Surface}/${Method}`,

			Kind: "Native" as const,

			Method,

			Surface,
		};
	});

/** Relay `DriveCalls` tile rows, keyed by exact Water surface and method. */
const DriveTiles: Tile[] = DriveCalls.map(({ Shape, Method }) => {
	const Surface = `ExtHostRPC/${Shape}`;

	return {
		Evidence: `DriveCalls:${Shape}/${Method}`,

		ID: `Cocoon/${Surface}/${Method}`,

		Kind: "Relay" as const,

		Method,

		Surface,
	};
});

/** Relay `DeltaCalls` tile rows, keyed by exact Water surface and method. */
const DeltaTiles: Tile[] = DeltaCalls.map(({ Shape, Method }) => {
	const Surface = `ExtHostRPC/${Shape}`;

	return {
		Evidence: `DeltaCalls:${Shape}/${Method}`,

		ID: `Cocoon/${Surface}/${Method}`,

		Kind: "Relay" as const,

		Method,

		Surface,
	};
});

/** All Cocoon tile rows: native bootstrap replies, drive calls and deltas. */
export const CocoonTiles: readonly Tile[] = [
	...DriveTiles,
	...DeltaTiles,
	...NativeTiles,
];

const ByKey: ReadonlyMap<string, Tile> = new Map(
	CocoonTiles.map((Tile) => [`${Tile.Surface}/${Tile.Method}`, Tile]),
);

/** Whether a `Surface` + `Method` pair has a Cocoon tile row. */
export function Known(Surface: string, Method: string): boolean {

	return ByKey.has(`${Surface}/${Method}`);
}

/** Returns the tile row for a `Surface` + `Method` pair, or `undefined`. */
export function Handle(
	Surface: string,

	Method: string,
): Tile | undefined {

	return ByKey.get(`${Surface}/${Method}`);
}

/** Returns the evidence witness of one tile row. */
export function Evidence_Of(Tile: Tile): string {

	return Tile.Evidence;
}

/** Returns every tile ID whose evidence is empty (must be empty). */
export function Evidence_Errors(): string[] {

	return CocoonTiles.filter((Tile) => Tile.Evidence.trim().length === 0).map(
		(Tile) => Tile.ID,
	);
}

/** Returns every malformed or duplicate tile ID (must be empty). */
export function Path_Errors(): string[] {

	const Errors: string[] = [];

	const Seen = new Set<string>();

	for (const Tile of CocoonTiles) {
		const Expected = `Cocoon/${Tile.Surface}/${Tile.Method}`;

		if (Tile.ID !== Expected) {
			Errors.push(`${Tile.ID}!=${Expected}`);
		}

		if (Seen.has(Tile.ID)) {
			Errors.push(`duplicate:${Tile.ID}`);
		}

		Seen.add(Tile.ID);
	}

	return Errors;
}

/**
 * Explicit `InitData` defaults with the reason each default is chosen.
 *
 * `environment.appLanguage` and `environment.appUriScheme` are not listed
 * here: they are resolved from the host (`Protocol/InitData`'s
 * `ResolveLanguage` / `ResolveUriScheme`), so their values are
 * environment-dependent rather than fixed defaults.
 */
export const InitDataDefaults: ReadonlyArray<{

	readonly Field: string;

	readonly Value: unknown;

	readonly Reason: string;
}> = [
	{

		Field: "autoStart",

		Reason: "Cocoon drives activation explicitly via Drive",

		Value: false,
	},

	{

		Field: "uiKind",

		Reason: "desktop extension host kind",

		Value: 1,
	},

	{

		Field: "workspace",

		Reason: "empty workspace until a workspace Tile exists",

		Value: null,
	},

	{

		Field: "remote.isRemote",

		Reason: "local extension host, no remote authority",

		Value: false,
	},

	{

		Field: "logLevel",

		Reason: "default ext-host log level",

		Value: 3,
	},

	{

		Field: "version",

		Reason: "product version fallback when product.json is absent",

		Value: "1.118.0",
	},

	{

		Field: "commit",

		Reason: "product commit fallback when product.json is absent",

		Value: "dev",
	},

	{

		Field: "quality",

		Reason: "product quality fallback when product.json is absent",

		Value: "stable",
	},

	{

		Field: "environment.appName",

		Reason: "product name fallback when product.json is absent",

		Value: "Land",
	},

	{

		Field: "telemetryInfo.devDeviceId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-dev-device",
	},

	{

		Field: "telemetryInfo.machineId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-machine",
	},

	{

		Field: "telemetryInfo.sqmId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-sqm",
	},
];
