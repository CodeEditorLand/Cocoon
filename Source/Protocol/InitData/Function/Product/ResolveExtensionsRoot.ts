/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ResolveExtensionsRoot.ts: `Out/extensions` when present, else `Out/../extensions`.
 *
 * @module Protocol/InitData/Function/Product/ResolveExtensionsRoot
 */

import fs from "node:fs";

import path from "node:path";

/** `Out/extensions` when present, else `Out/../extensions`. */
export default (Out: string): string => {

	const Direct = path.join(Out, "extensions");

	if (fs.existsSync(Direct)) return Direct;

	return path.resolve(Out, "../extensions");
};
