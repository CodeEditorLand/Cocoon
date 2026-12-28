/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowExecute.ts: TaskFlowExecute.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowExecute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import NoteTaskDTOs from "../../../Task/Function/NoteTaskDTOs.js";

import NoteTaskProvider from "../../../Task/Function/NoteTaskProvider.js";

import TaskFlowIDOf from "../../Function/TaskFlowIDOf.js";

import TaskFlowOptionsOf from "../../Function/TaskFlowOptionsOf.js";

import TaskFlowProviderForType from "../../Function/TaskFlowProviderForType.js";

import TaskFlowProvidersOf from "../../Function/TaskFlowProvidersOf.js";

import TaskFlowTaskOf from "../../Function/TaskFlowTaskOf.js";

import TaskFlowTypeOf from "../../Function/TaskFlowTypeOf.js";

import TaskFlowStart from "./TaskFlowStart.js";

/** Handles `ExtHostTaskService$executeTask` and its vanilla aliases. */

export default async (
	State: ReverseState,

	Payload: any,

	Method: string,
): Promise<any> => {

	const Task = TaskFlowTaskOf(Payload);

	if (!Task || typeof Task !== "object") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTask:${Method}`,
		);
	}

	const Options = TaskFlowOptionsOf(Payload);

	const Providers = TaskFlowProvidersOf(Payload);

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

	const Type = TaskFlowTypeOf(Task);

	const Provider = TaskFlowProviderForType(Providers, Type);

	if (!Provider && Type !== "shell" && Type !== "process") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskProvider:${Method}:${Type || "unknown"}`,
		);
	}

	const ExecutionID = TaskFlowIDOf(
		Task,

		Options.runId ?? Options.RunID,
	);

	if (!ExecutionID) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskID:${Method}`,
		);
	}

	const StartID =
		typeof Options.startId === "string" && Options.startId.length > 0
			? Options.startId
			: ExecutionID;

	const TerminalID =
		typeof Options.terminalId === "number" &&
		Number.isFinite(Options.terminalId)

			? Options.terminalId
			: 0;

	const ProcessID =
		typeof Options.processId === "number" &&
		Number.isFinite(Options.processId)

			? Options.processId
			: typeof Options.pid === "number" && Number.isFinite(Options.pid)

				? Options.pid
				: typeof Task.processId === "number" &&
					  Number.isFinite(Task.processId)

					? Task.processId
					: 0;

	let ResolvedTask = Task._id ? Task : { ...Task, _id: ExecutionID };

	if (Provider) {
		try {
			const Resolved = await ProxyOf(State, "ExtHostTask").$resolveTask(
				Provider.Handle,

				Task,
			);

			if (Resolved && typeof Resolved === "object") {
				ResolvedTask = {
					...Task,
					...Resolved,

					_id: Resolved._id ?? Task._id ?? ExecutionID,
				};

				NoteTaskDTOs(State, [ResolvedTask]);
			}
		} catch {
			// A provider without `resolveTask` throws inside the vanilla
			// ExtHostTask; keep the supplied DTO and continue the start.
			// swallow-policy: justified expected missing resolveTask fallback
		}
	}

	const Resolved = ResolvedTask._id
		? ResolvedTask
		: { ...ResolvedTask, _id: ExecutionID };

	await TaskFlowStart(
		State,

		Resolved,

		ExecutionID,

		StartID,

		TerminalID,

		ProcessID,
	);

	return { id: ExecutionID, task: Resolved };
};
