/**
 * # Cocoon/Source/Configuration/Route/Function/PresetRecord.ts: resolves a Mountain preset into a route record.
 *
 * @module Configuration/Route/Function/PresetRecord
 */

import type RouteRecord from "../Interface/RouteRecord.js";

import MountainPresets from "../Value/MountainPresets.js";

/** Resolves a canonical Mountain preset name into a route record. */
export default (Name: string): RouteRecord | undefined => {

	const Row = MountainPresets.find((Each) => Each.Name === Name);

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
