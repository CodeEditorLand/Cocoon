/**
 * # Cocoon/Source/Configuration/Route/Value/Overlays.ts: `.env.Land.*` overlays to implied route preset.
 *
 * @module Configuration/Route/Value/Overlays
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
