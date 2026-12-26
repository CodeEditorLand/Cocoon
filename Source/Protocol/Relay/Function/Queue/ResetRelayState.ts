/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/ResetRelayState.ts: clears every process-wide ext-host capture recorded by Relay.
 *
 * @module Protocol/Relay/Function/Queue/ResetRelayState
 */

import State from "../../Value/State.js";

/**
 * Clears every process-wide ext-host capture recorded by this module. Called
 * when Cocoon starts a new extension-host protocol session so a restart or
 * reconnect never inherits provider handles, queued events or pending
 * quick-input promises from the previous session.
 */
export default (): void => {

	State.DecorationProviders.clear();

	State.UriHandlers.clear();

	State.TaskProviders.clear();

	State.QuickInputEvents.length = 0;

	for (const Wake of State.QuickInputWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}

	for (const Finish of [...State.QuickInputShowPending.values()]) {
		try {
			Finish(undefined);
		} catch {}
	}

	State.QuickInputShowPending.clear();

	for (const Finish of [...State.QuickInputInputPending.values()]) {
		try {
			Finish(undefined);
		} catch {}
	}

	State.QuickInputInputPending.clear();

	State.QuickInputInputID = 0;

	State.TestEvents.length = 0;

	for (const Wake of State.TestEventWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}
};
