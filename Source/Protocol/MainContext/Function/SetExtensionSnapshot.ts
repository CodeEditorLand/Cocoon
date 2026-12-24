/**
 * # Cocoon/Source/Protocol/MainContext/Function/SetExtensionSnapshot.ts: seeds the extension snapshot.
 *
 * @module Protocol/MainContext/Function/SetExtensionSnapshot
 */

import State from "../Value/State.js";

/** Seeds the extension snapshot used by `$getExtension` (called by `Drive`). */
export default (Extensions: any): void => {
	const All = Array.isArray(Extensions)
		? Extensions
		: Array.isArray(Extensions?.allExtensions)
			? Extensions.allExtensions
			: [];

	State.ExtensionDescriptions = All;
};
