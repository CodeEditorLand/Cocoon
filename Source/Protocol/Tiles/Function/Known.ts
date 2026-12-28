/**
 * # Cocoon/Source/Protocol/Tiles/Function/Known.ts: whether a surface/method pair has a tile.
 *
 * @module Protocol/Tiles/Function/Known
 */

import ByKey from "../Value/ByKey.js";

/** Whether a `Surface` + `Method` pair has a Cocoon tile row. */
export default (Surface: string, Method: string): boolean => {

	return ByKey.has(`${Surface}/${Method}`);
};
