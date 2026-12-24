/**
 * # Cocoon/Source/Protocol/Tiles/Function/Evidence_Of.ts: evidence witness of one tile row.
 *
 * @module Protocol/Tiles/Function/Evidence_Of
 */

import type Tile from "../Interface/Tile.js";

/** Returns the evidence witness of one tile row. */
export default (Tile: Tile): string => Tile.Evidence;
