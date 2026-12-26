/**
 * # Cocoon/Source/Protocol/Tiles/Function/Path_Errors.ts: malformed or duplicate tile IDs.
 *
 * @module Protocol/Tiles/Function/Path_Errors
 */

import CocoonTiles from "../Value/CocoonTiles.js";

/** Returns every malformed or duplicate tile ID (must be empty). */
export default (): string[] => {

	const Errors: string[] = [];

	const Seen = new Set<string>();

	for (const Tile of CocoonTiles) {
		const Expected = `Cocoon/${Tile.Surface}/${Tile.Method}`;

		if (Tile.ID !== Expected) {
			Errors.push(`${Tile.ID}!=${Expected}`);
		}

		if (Seen.has(Tile.ID)) {
			Errors.push(`duplicate:${Tile.ID}`);
		}

		Seen.add(Tile.ID);
	}

	return Errors;
};
