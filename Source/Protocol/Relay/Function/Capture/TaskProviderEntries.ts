/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/TaskProviderEntries.ts: returns the task providers currently registered by the ext host.
 *
 * @module Protocol/Relay/Function/Capture/TaskProviderEntries
 */

import type TaskProviderEntry from "../../Interface/TaskProviderEntry.js";

import State from "../../Value/State.js";

/** Return the task providers currently registered by the ext host. */
export default (): TaskProviderEntry[] => {

	return [...State.TaskProviders.entries()].map(([Handle, Type]) => ({
		Handle,
		Type,
	}));
};
