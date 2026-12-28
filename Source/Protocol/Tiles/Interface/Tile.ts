/**
 * # Cocoon/Source/Protocol/Tiles/Interface/Tile.ts: one Cocoon tile row.
 *
 * @module Protocol/Tiles/Interface/Tile
 */

import type Kind from "../Type/Kind.js";

/** One Cocoon tile row. */
export default interface Tile {

	readonly ID: string;

	readonly Surface: string;

	readonly Method: string;

	readonly Kind: Kind;

	readonly Evidence: string;
}
