/**
 * # Cocoon/Source/Protocol/Tiles/Function/Handle.ts: returns the tile row for a surface/method pair.
 *
 * @module Protocol/Tiles/Function/Handle
 */

import type Tile from "../Interface/Tile.js";

import ByKey from "../Value/ByKey.js";

/** Returns the tile row for a `Surface` + `Method` pair, or `undefined`. */
export default (Surface: string, Method: string): Tile | undefined => {

	return ByKey.get(`${Surface}/${Method}`);
};
