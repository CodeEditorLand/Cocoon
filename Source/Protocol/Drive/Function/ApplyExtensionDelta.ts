/**
 * # Cocoon/Source/Protocol/Drive/Function/ApplyExtensionDelta.ts: sends the computed snapshot delta.
 *
 * @module Protocol/Drive/Function/ApplyExtensionDelta
 */

import ExtensionDelta from "./ExtensionDelta.js";

/** Sends the computed snapshot delta through `$deltaExtensions`. */
export default (async (
	RPC: any,

	ExtHostContext: any,

	Previous: any,

	Next: any,
): Promise<void> => {
	await RPC.getProxy(ExtHostContext.ExtHostExtensionService).$deltaExtensions(
		ExtensionDelta(Previous, Next),
	);
});
