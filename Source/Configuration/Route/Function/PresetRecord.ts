/**
 * # Cocoon/Source/Configuration/Route/Function/PresetRecord.ts: resolves a Mountain preset into a route record.
 *
 * @module Configuration/Route/Function/PresetRecord
 *
 * ## Contract
 *
 * - `Fn(Name: string) -> RouteRecord | undefined`: the `RouteRecord` built
 *   from the `Body` of the generated `MountainPresets` flat map row keyed by
 *   `Body.Name` (`Route` is the preset `Name`), or `undefined` when no row
 *   matches.
 *
 * ## Limits
 *
 * - Copies only the six route dimensions; it does not validate them or read
 *   the environment.
 */

import type RouteRecord from "../Interface/RouteRecord.js";
import MountainPresets from "../Value/MountainPresets.js";

/** Resolves a canonical Mountain preset name into a route record. */
export default (Name: string): RouteRecord | undefined => {
	const Row = MountainPresets[Name]?.Body;

	if (!Row) return undefined;

	return {
		Compile: Row.Compile,

		ExtensionHost: Row.ExtensionHost,

		Route: Row.Name,

		Shell: Row.Shell,

		Transport: Row.Transport,

		Workbench: Row.Workbench,
	};
};
