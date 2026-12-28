/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/LoadVSBufferClass.ts: LoadVSBufferClass.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/LoadVSBufferClass
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import ResolveOut from "../../../../Rest/Function/ResolveOut.js";

import VSBufferClassPromise from "../../State/VSBufferClassPromise.js";

/** Loads the Rest output's `VSBuffer` class (same module URL as the RPC). */

export default (): Promise<any> => {

	if (!VSBufferClassPromise.Value) {
		VSBufferClassPromise.Value = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				return (
					await import(
						pathToFileURL(
							path.join(Root, "vs/base/common/buffer.js"),
						).href
					)
				)?.VSBuffer;
			} catch {
				/* swallow-policy: justified expected optional module load fallback */
				return undefined;
			}
		})();
	}

	return VSBufferClassPromise.Value;
};
