/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowStart.ts: TaskFlowStart.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowStart
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import NoteTaskExecutionStarted from "../../../Task/Function/NoteTaskExecutionStarted.js";

/** Emits the ext-host task start lifecycle for one execution. */

export default async (
	State: ReverseState,

	Task: any,

	ExecutionID: string,

	StartID: string,

	TerminalID: number,

	ProcessID: number,
): Promise<void> => {

	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	const Definition =
		Task?.definition && typeof Task.definition === "object"
			? Task.definition
			: {};

	await ExtHostTask.$onWillStartTask(ExecutionID, StartID);

	await ExtHostTask.$onDidStartTask(
		{ id: ExecutionID, task: Task },

		TerminalID,

		Definition,

		StartID,
	);

	NoteTaskExecutionStarted(
		State,

		ExecutionID,

		Task,

		StartID,

		TerminalID,
	);

	// Vanilla MainThreadTask reports ProcessStarted after the task start; the
	// reverse flow has no OS pid for extension/custom tasks, so the payload's
	// processId/pid (or 0) is forwarded. Local spawns keep their real pid path.
	await ExtHostTask.$onDidStartTaskProcess({
		id: ExecutionID,
		processId: ProcessID,
	});
};
