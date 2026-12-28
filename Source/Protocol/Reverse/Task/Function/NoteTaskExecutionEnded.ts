/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NoteTaskExecutionEnded.ts: NoteTaskExecutionEnded.
 *
 * @module Protocol/Reverse/Task/Function/NoteTaskExecutionEnded
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

/** Marks one task execution ended. */

export default (
	State: ReverseState,

	ExecutionID: string,
): void => {

	const Execution = State.Tasks.Executions.get(ExecutionID);

	if (Execution) Execution.Phase = "Ended";
};
