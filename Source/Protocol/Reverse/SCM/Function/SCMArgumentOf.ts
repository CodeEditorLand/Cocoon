/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMArgumentOf.ts: SCMArgumentOf.
 *
 * @module Protocol/Reverse/SCM/Function/SCMArgumentOf
 */

// ============================================================================
// SCM input-box value, selected-repository and resource-command
// callbacks.
//
// Compiled reference:
// - `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostSCM.js`
//   declares `$onInputBoxValueChange(sourceControlHandle, value)`,
//   `$setSelectedSourceControl(selectedSourceControlHandle)` and
//   `$executeResourceCommand(sourceControlHandle, groupHandle, handle,
//   preserveFocus)` on `ExtHostSCM`.
// - `.../browser/mainThreadSCM.js` calls the first two from the workbench
//   input-box `onDidChange` and `ISCMViewService.onDidFocusRepository`, and
//   `MainThreadSCMResource.open` calls `$executeResourceCommand` with the
//   source-control, group and resource handles.
//
// Wire shapes accepted here: positional arrays (`[handle, value]`,
// `[sourceControlHandle, groupHandle, resourceHandle, preserveFocus]`, the
// Mountain wire shape) and named object fields (`handle`/`sourceControlHandle`,
// `value`, `groupHandle`, `resourceHandle`, `preserveFocus`). Every route also
// accepts the vanilla `ExtHostSCM$<method>` alias.
//
// State machine: InputBoxIdle -> ValueChanged -> Notified;
// SelectedProvider -> Selected -> Notified. `$executeResourceCommand` is a
// Request so the workbench receives the ext-host command result.
// ============================================================================

/** Reads a positional or named argument for one SCM callback route. */

export default (
	Payload: any,

	Index: number,

	Keys: string[],
): any => {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) return Payload[Key];
		}
	}

	return undefined;
};
