/**
 * # Cocoon/Source/Protocol/Tiles/Value/DeltaTiles.ts: relay DeltaCalls tile rows.
 *
 * @module Protocol/Tiles/Value/DeltaTiles
 */

import DeltaCalls from "../../Drive/Value/DeltaCalls.js";

import type Tile from "../Interface/Tile.js";

/** Relay `DeltaCalls` tile rows, keyed by exact `ExtHostRPC/<Shape>` surface and method. */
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

export default DeltaTiles;
