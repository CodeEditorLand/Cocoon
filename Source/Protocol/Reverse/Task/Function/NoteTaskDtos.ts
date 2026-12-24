/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskDtos.ts: NoteTaskDtos.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskDtos
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import TaskFlowIdOf from "../../TaskFlow/Function/TaskFlowIdOf.js";

/** Records task DTOs captured from provider replies. */

export default (State: ReverseState, Tasks: any[]): void => {
	for (const Task of Tasks) {
		const Id = TaskFlowIdOf(Task);

		if (Id) State.Tasks.Tasks.set(Id, Task);
	}

	State.Tasks.Fetched += Tasks.length;
};
