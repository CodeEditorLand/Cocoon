/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskProvider.ts: NoteTaskProvider.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskProvider
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import type TaskFlowProviderRef from "../../Contract/Interface/TaskFlowProviderRef.js";

/** Records one task provider learned from a payload or Relay capture. */

export default (
	State: ReverseState,

	Provider: TaskFlowProviderRef,
): void => {

	State.Tasks.Providers.set(Provider.Handle, {
		Handle: Provider.Handle,

		Type: Provider.Type,
	});
};
