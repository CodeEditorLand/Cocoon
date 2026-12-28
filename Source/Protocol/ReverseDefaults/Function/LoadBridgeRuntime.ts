/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/LoadBridgeRuntime.ts: loads the workbench buffer/proxy/protocol classes.
 *
 * @module Protocol/ReverseDefaults/Function/LoadBridgeRuntime
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import ResolveOut from "../../Rest/Function/ResolveOut.js";

import type BridgeRuntime from "../Interface/BridgeRuntime.js";

import State from "../Value/State.js";

/** Loads the workbench buffer/proxy/protocol classes from the Rest output. */
export default (): Promise<BridgeRuntime | undefined> => {

	if (State.RuntimePromise) return State.RuntimePromise;

	const Loading = (async () => {
		try {
			const Root = (globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

			if (typeof Root !== "string" || Root.length === 0) {
				return undefined;
			}

			const Load = async (Relative: string): Promise<any> => {
				try {
					return await import(
						pathToFileURL(path.join(Root, Relative)).href
					);
				} catch {
					/* swallow-policy: justified expected optional module load fallback */
					return undefined;
				}
			};

			const BufferModule = await Load("vs/base/common/buffer.js");

			const ProxyModule = await Load(
				"vs/workbench/services/extensions/common/proxyIdentifier.js",
			);

			const ProtocolModule = await Load(
				"vs/workbench/services/extensions/common/extensionHostProtocol.js",
			);

			if (
				!BufferModule?.VSBuffer &&
				!ProxyModule?.SerializableObjectWithBuffers &&
				!ProtocolModule?.MessageType
			) {
				return undefined;
			}

			return {
				MessageType: ProtocolModule?.MessageType,

				SerializableObjectWithBuffers:
					ProxyModule?.SerializableObjectWithBuffers,

				VSBuffer: BufferModule?.VSBuffer,

				createMessageOfType: ProtocolModule?.createMessageOfType,
			};
		} catch {
			/* swallow-policy: justified expected optional bridge runtime load fallback */
			return undefined;
		}
	})().then((Runtime) => {
		// Allow a later call to retry after the Rest output becomes
		// available (for example when `_VSCODE_FILE_ROOT` is set late).
		if (!Runtime) State.RuntimePromise = undefined;

		return Runtime;
	});

	State.RuntimePromise = Loading;

	return Loading;
};
