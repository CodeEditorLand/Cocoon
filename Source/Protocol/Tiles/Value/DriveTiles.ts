/**
 * # Cocoon/Source/Protocol/Tiles/Value/DriveTiles.ts: relay DriveCalls tile rows.
 *
 * @module Protocol/Tiles/Value/DriveTiles
 */

import type Tile from "../Interface/Tile.js";

import DriveCalls from "../../Drive/Value/DriveCalls.js";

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

export default DriveTiles;
