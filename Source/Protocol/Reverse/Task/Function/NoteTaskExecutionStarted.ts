/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskExecutionStarted.ts: NoteTaskExecutionStarted.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskExecutionStarted
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

/** Records one started task execution. */

export default (
	State: ReverseState,

	ExecutionID: string,

	Task: any,

	StartID: string,

	TerminalID: number,
): void => {

	State.Tasks.Executions.set(ExecutionID, {
		Phase: "Started",

		StartID,

		Task,

		TerminalID,
	});

	if (Task) State.Tasks.Tasks.set(ExecutionID, Task);
};
