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
		const Candidate = Task?.name ?? Task?.definition?.name;

		if (Candidate === Name) return Task;
	}

	return undefined;
};
