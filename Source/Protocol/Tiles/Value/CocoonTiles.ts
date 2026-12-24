/**
 * # Cocoon/Source/Protocol/Tiles/Value/CocoonTiles.ts: all Cocoon tile rows.
 *
 * @module Protocol/Tiles/Value/CocoonTiles
 */

import type Tile from "../Interface/Tile.js";

import DeltaTiles from "./DeltaTiles.js";

import DriveTiles from "./DriveTiles.js";

import NativeTiles from "./NativeTiles.js";

/** All Cocoon tile rows: native bootstrap replies, drive calls and deltas. */
const CocoonTiles: readonly Tile[] = [
	...DriveTiles,
	...DeltaTiles,
	...NativeTiles,
];

export default CocoonTiles;
