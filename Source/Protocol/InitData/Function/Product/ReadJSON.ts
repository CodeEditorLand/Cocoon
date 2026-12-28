/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ReadJSON.ts: parses a JSON file or returns `undefined`.
 *
 * @module Protocol/InitData/Function/Product/ReadJSON
 */

import fs from "node:fs";

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

/** Parses a JSON file or returns `undefined`. */
export default (File: string): any => {

	try {
		const Decoded = DecodeBoundaryJSON(fs.readFileSync(File, "utf8"));

		return Decoded.Accept ? Decoded.Value : undefined;
	} catch {
		/* swallow-policy: justified expected missing or invalid init-data fallback */
		return undefined;
	}
};
