/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowTerminate.ts: TaskFlowTerminate.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowTerminate
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TaskFlowIdOf from "../../Function/TaskFlowIdOf.js";

import TaskFlowOptionsOf from "../../Function/TaskFlowOptionsOf.js";

import TaskFlowEnd from "./TaskFlowEnd.js";

/** Handles `ExtHostTaskService$terminateTask` and its vanilla aliases. */

export default (async (
	State: ReverseState,

	Payload: any,

	Method: string,): Promise<any> => {
	const Raw = Array.isArray(Payload)
		? Payload[0]
		: (Payload?.execution ?? Payload);

	const Options = TaskFlowOptionsOf(Payload);

	const Task = Raw && typeof Raw === "object" ? Raw : undefined;

	const ExecutionId = TaskFlowIdOf(
		Task,

		typeof Raw === "string" || typeof Raw === "number"
			? Raw
			: (Options.runId ?? Options.RunId),
	);

	if (!ExecutionId) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	const ExitCode =
		typeof Options.exitCode === "number" &&
		Number.isFinite(Options.exitCode)
			? Options.exitCode
			: undefined;

	const StartId =
		typeof Options.startId === "string" && Options.startId.length > 0
			? Options.startId
			: State.Tasks.Executions.get(ExecutionId)?.StartId;

	await TaskFlowEnd(State, ExecutionId, ExitCode, StartId);

	return { id: ExecutionId, terminated: true };
});
