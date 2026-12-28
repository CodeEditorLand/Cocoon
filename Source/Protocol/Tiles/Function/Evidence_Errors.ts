/**
 * # Cocoon/Source/Protocol/Tiles/Function/Evidence_Errors.ts: tile IDs with empty evidence.
 *
 * @module Protocol/Tiles/Function/Evidence_Errors
 */

import CocoonTiles from "../Value/CocoonTiles.js";

/** Returns every tile ID whose evidence is empty (must be empty). */
export default (): string[] => {

	return CocoonTiles.filter((Tile) => Tile.Evidence.trim().length === 0).map(
		(Tile) => Tile.ID,
	);
};
