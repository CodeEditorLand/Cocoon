/**
 * # Cocoon/Source/Protocol/Tiles.ts: Cocoon tile rows and InitData defaults.
 *
 * @module Protocol/Tiles
 *
 * ## Contract
 *
 * - `Kind`: `"Native" | "Relay" | "Discard" | "Upstream"` (product intent; the
 *   classification owner is Water, this table is the temporary authored
 *   override until `ProductTile` rows exist).
 * - `Tile`: `{ ID, Surface, Method, Kind, Evidence }`; `ID` is
 *   `Cocoon/<Surface>/$<Method>`, `Surface` is a Water `ExtHostRPC/<Shape>`
 *   surface, `Method` is a `$` method, and `Evidence` is a non-empty witness.
 * - `CocoonTiles`: the 4 `DriveCalls` rows (`Relay` into the hosted extension
 *   host) plus the 6 `NativeHandlers` rows (`Native` bootstrap replies); no
 *   duplicates.
 * - `DiscardRule`: the shared `Discard` reason prefix
 *   `Cocoon:MainContext:UnimplementedBootstrap:` for every other `MainContext`
 *   method (covered by `Test/MainContext.test.ts`, not enumerated here).
 * - `InitDataDefaults`: explicit `InitData` defaults with a reason each
 *   (`autoStart`, `uiKind`, `workspace`, `remote.isRemote`, `logLevel`,
 *   `version`, `commit`, `quality`, `appName`, telemetry seeds).
 * - `MUST` keep `ID` unique and every `Surface`/`Method` a declared Water
 *   protocol method; `Test/Tiles.test.ts` proves it.
 *
 * ## Limits
 *
 * - Does not enumerate the 559 `Discard` methods; the rule is the single
 *   `DiscardRule` prefix.
 * - `InitDataDefaults` is a documented projection, not a runtime transform;
 *   `Protocol/InitData.ts` applies the defaults.
 */

import { DriveCalls } from "./Drive.js";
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

/** Shared discard reason prefix for unclassified `MainContext` methods. */
export const DiscardRule =
	"Cocoon:MainContext:UnimplementedBootstrap:" as const;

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

/** All Cocoon tile rows: native bootstrap replies and drive calls. */
export const CocoonTiles: readonly Tile[] = [...DriveTiles, ...NativeTiles];

/** Explicit `InitData` defaults with the reason each default is chosen. */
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
