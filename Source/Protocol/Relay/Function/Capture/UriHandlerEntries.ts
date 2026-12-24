/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/UriHandlerEntries.ts: returns the URI handlers currently registered by the ext host.
 *
 * @module Protocol/Relay/Function/Capture/UriHandlerEntries
 */

import type UriHandlerEntry from "../../Interface/UriHandlerEntry.js";

import State from "../../Value/State.js";

/** Return the URI handlers currently registered by the ext host. */
export default (): UriHandlerEntry[] => {
	return [...State.UriHandlers.entries()].map(([Handle, Handler]) => ({
		DisplayName: Handler.DisplayName,
		ExtensionId: Handler.ExtensionId,
		Handle,
	}));
};
