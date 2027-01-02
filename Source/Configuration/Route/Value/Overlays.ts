/**
 * # Cocoon/Source/Configuration/Route/Value/Overlays.ts: `.env.Land.*` overlays to implied route preset.
 *
 * @module Configuration/Route/Value/Overlays
 *
 * ## Contract
 *
 * - `Overlays`: the 13 `.env.Land.*` overlay names mapped to the route preset
 *   they imply, or `null` for overlays that imply no preset (tier-only),
 *   mirroring Vine `Route::OVERLAYS`; `OverlayPolicy` resolves the preset to
 *   its policy.
 *
 * ## Limits
 *
 * - Read-only table; it does not resolve policies or read the environment.
 */

/** `.env.Land.*` overlays -> implied route preset (mirrors Vine `Route::OVERLAYS`). */
const Overlays: ReadonlyArray<readonly [string, string | null]> = [
	["Bundled", "Bundled"],

	["Diagnostics", null],

	["Extensions", null],

	["Full", null],

	["Node", null],

	["NodeFirst", null],

	["PostHog", null],

	["Production", null],

	["Production.Node", null],

	["Production.Shim", null],

	["RustOnly", null],

	["Shim", null],

	["Telemetry", null],
];

export default Overlays;
