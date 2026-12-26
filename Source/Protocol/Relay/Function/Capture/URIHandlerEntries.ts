/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/URIHandlerEntries.ts: returns the URI handlers currently registered by the ext host.
 *
 * @module Protocol/Relay/Function/Capture/URIHandlerEntries
 */

import type URIHandlerEntry from "../../Interface/URIHandlerEntry.js";

import State from "../../Value/State.js";

/** Return the URI handlers currently registered by the ext host. */
export default (): URIHandlerEntry[] => {

	return [...State.UriHandlers.entries()].map(([Handle, Handler]) => ({
		DisplayName: Handler.DisplayName,
		ExtensionID: Handler.ExtensionID,
		Handle,
	}));
};
