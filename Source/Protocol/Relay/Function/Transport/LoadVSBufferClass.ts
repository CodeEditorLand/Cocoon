/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/LoadVSBufferClass.ts: loads the workbench's `VSBuffer` class from the Rest output.
 *
 * @module Protocol/Relay/Function/Transport/LoadVSBufferClass
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import ResolveOut from "../../../Rest/Function/ResolveOut.js";

import State from "../../Value/State.js";

/**
 * Load the workbench's `VSBuffer` class from the Rest output module the
 * ext-host `RPCProtocol` imports (`vs/base/common/buffer.js`). The exact same
 * file URL must be used so `instanceof VSBuffer` in `serializeReplyOK` holds.
 */
export default (): Promise<any> => {
	if (State.VSBufferClassPromise) return State.VSBufferClassPromise;

	const Loading = (async () => {
		try {
			const Root =
				(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

			if (typeof Root !== "string" || Root.length === 0) {
				return undefined;
			}

			const Module = await import(
				pathToFileURL(path.join(Root, "vs/base/common/buffer.js"))
					.href
			);

			return Module?.VSBuffer;
		} catch {
			return undefined;
		}
	})();

	State.VSBufferClassPromise = Loading;

	return Loading;
};
