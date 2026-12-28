/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Serialization/Function/LoadSerializableWrapper.ts: LoadSerializableWrapper.
 *
 * @module Protocol/Reverse/Notebook/Serialization/Function/LoadSerializableWrapper
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import ResolveOut from "../../../../Rest/Function/ResolveOut.js";

import SerializableWrapperPromise from "../../State/SerializableWrapperPromise.js";

export default (): Promise<any> => {

	if (!SerializableWrapperPromise.Value) {
		SerializableWrapperPromise.Value = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				return (
					await import(
						pathToFileURL(
							path.join(
								Root,

								"vs/workbench/services/extensions/common/proxyIdentifier.js",
							),
						).href
					)
				)?.SerializableObjectWithBuffers;
			} catch {
				/* swallow-policy: justified expected optional module load fallback */
				return undefined;
			}
		})();
	}

	return SerializableWrapperPromise.Value;
};
