/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/DecorationProviderEntries.ts: returns the decoration providers currently registered by the ext host.
 *
 * @module Protocol/Relay/Function/Capture/DecorationProviderEntries
 */

import type DecorationProviderEntry from "../../Interface/DecorationProviderEntry.js";

import State from "../../Value/State.js";

/** Return the decoration providers currently registered by the ext host. */
export default (): DecorationProviderEntry[] => {

	return [...State.DecorationProviders.entries()].map(([Handle, Label]) => ({
		Handle,
		Label,
	}));
};
