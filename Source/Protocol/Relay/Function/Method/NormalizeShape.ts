/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/NormalizeShape.ts: resolves the short `MainThread*` name from either surface spelling.
 *
 * @module Protocol/Relay/Function/Method/NormalizeShape
 */

import SurfaceName from "./SurfaceName.js";

/** Resolve the short `MainThread*` name from either surface spelling. */
export default (Surface: string): string => {

	const Name = SurfaceName(Surface);

	return Name.endsWith("Shape") ? Name.slice(0, -"Shape".length) : Name;
};
