/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/TaskMirrorFindByName.ts: TaskMirrorFindByName.
 *
 * @module Protocol/Reverse/Task/Function/TaskMirrorFindByName
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

/** Finds a mirrored task by its display name. */

export default (State: ReverseState, Name: unknown): any => {

	if (typeof Name !== "string" || Name.length === 0) return undefined;

	for (const Task of State.Tasks.Tasks.values()) {
		if ((Task?.name ?? Task?.definition?.name) === Name) return Task;
	}

	return undefined;
};
