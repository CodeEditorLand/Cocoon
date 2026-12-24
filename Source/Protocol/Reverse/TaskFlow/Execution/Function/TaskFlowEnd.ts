/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowEnd.ts: TaskFlowEnd.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowEnd
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import NoteTaskExecutionEnded from "../../../Task/Function/NoteTaskExecutionEnded.js";

/** Emits the ext-host task end lifecycle for one execution. */

export default (async (
	State: ReverseState,

	ExecutionId: string,

	ExitCode?: number,

	StartId?: string,): Promise<void> => {
	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	if (typeof ExitCode === "number" && Number.isFinite(ExitCode)) {
		await ExtHostTask.$onDidEndTaskProcess({
			exitCode: ExitCode,

			id: ExecutionId,
		});
	}

	await ExtHostTask.$OnDidEndTask({ id: ExecutionId }, StartId);

	NoteTaskExecutionEnded(State, ExecutionId);
});
