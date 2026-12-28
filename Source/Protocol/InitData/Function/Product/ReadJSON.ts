/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ReadJSON.ts: parses a JSON file or returns `undefined`.
 *
 * @module Protocol/InitData/Function/Product/ReadJSON
 */

import fs from "node:fs";

/** Parses a JSON file or returns `undefined`. */
export default (File: string): any => {
	try {
		return JSON.parse(fs.readFileSync(File, "utf8"));
	} catch {
		/* swallow-policy: justified expected missing or invalid init-data fallback */
		return undefined;
	}
};
