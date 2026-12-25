/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskExecutionStarted.ts: NoteTaskExecutionStarted.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskExecutionStarted
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

/** Records one started task execution. */

export default (
	State: ReverseState,

	ExecutionId: string,

	Task: any,

	StartId: string,

	TerminalId: number,
): void => {
	State.Tasks.Executions.set(ExecutionId, {
		Phase: "Started",

		StartId,

		Task,

		TerminalId,
	});

	if (Task) State.Tasks.Tasks.set(ExecutionId, Task);
};
