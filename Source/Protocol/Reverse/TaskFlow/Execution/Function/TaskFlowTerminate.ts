/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowTerminate.ts: TaskFlowTerminate.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowTerminate
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TaskFlowIDOf from "../../Function/TaskFlowIDOf.js";

import TaskFlowOptionsOf from "../../Function/TaskFlowOptionsOf.js";

import TaskFlowEnd from "./TaskFlowEnd.js";

/** Handles `ExtHostTaskService$terminateTask` and its vanilla aliases. */

export default async (
	State: ReverseState,

	Payload: any,

	Method: string,
): Promise<any> => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.execution ?? Payload);

	const Options = TaskFlowOptionsOf(Payload);

	const ExecutionID = TaskFlowIDOf(
		Raw && typeof Raw === "object" ? Raw : undefined,

		typeof Raw === "string" || typeof Raw === "number"
			? Raw
			: (Options.runId ?? Options.RunId),
	);

	if (!ExecutionID) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	const ExitCode =
		typeof Options.exitCode === "number" &&
		Number.isFinite(Options.exitCode)

			? Options.exitCode
			: undefined;

	const StartID =
		typeof Options.startId === "string" && Options.startId.length > 0
			? Options.startId
			: State.Tasks.Executions.get(ExecutionID)?.StartID;

	await TaskFlowEnd(State, ExecutionID, ExitCode, StartID);

	return { id: ExecutionID, terminated: true };
};
