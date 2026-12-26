/**
 * # Cocoon/Source/Protocol/Socket/Function/PipePath.ts: named pipe or unix socket path.
 *
 * @module Protocol/Socket/Function/PipePath
 */

import crypto from "node:crypto";

import os from "node:os";

import path from "node:path";

/** Named pipe (win32) or unix socket path for one extension-host run. */
export default (
	Platform: NodeJS.Platform = process.platform,

	ID: string = crypto.randomUUID(),
): string => {

	return Platform === "win32"
		? `\\\\.\\pipe\\land-exthost-${ID}`
		: path.join(os.tmpdir(), `land-exthost-${ID}.sock`);
};
