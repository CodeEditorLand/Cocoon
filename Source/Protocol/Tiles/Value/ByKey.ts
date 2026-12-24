/**
 * # Cocoon/Source/Protocol/Tiles/Value/ByKey.ts: tile lookup by surface and method.
 *
 * @module Protocol/Tiles/Value/ByKey
 */

import type Tile from "../Interface/Tile.js";

import CocoonTiles from "./CocoonTiles.js";

/** Tile rows keyed by `Surface/Method`. */
const ByKey: ReadonlyMap<string, Tile> = new Map(
	CocoonTiles.map((Tile) => [`${Tile.Surface}/${Tile.Method}`, Tile]),
);

export default ByKey;
