/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskDTOs.ts: NoteTaskDTOs.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskDTOs
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import TaskFlowIDOf from "../../TaskFlow/Function/TaskFlowIDOf.js";

/** Records task DTOs captured from provider replies. */

export default (State: ReverseState, Tasks: any[]): void => {

	for (const Task of Tasks) {
		const ID = TaskFlowIDOf(Task);

		if (ID) State.Tasks.Tasks.set(ID, Task);
	}

	State.Tasks.Fetched += Tasks.length;
};
