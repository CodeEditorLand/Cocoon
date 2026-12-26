/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowGetExecution.ts: TaskFlowGetExecution.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowGetExecution
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import NoteTaskProvider from "../../../Task/Function/NoteTaskProvider.js";

import TaskMirrorFindByName from "../../../Task/Function/TaskMirrorFindByName.js";

import TaskFlowIDOf from "../../Function/TaskFlowIDOf.js";

import TaskFlowOptionsOf from "../../Function/TaskFlowOptionsOf.js";

import TaskFlowProviderForType from "../../Function/TaskFlowProviderForType.js";

import TaskFlowProvidersOf from "../../Function/TaskFlowProvidersOf.js";

import TaskFlowTaskOf from "../../Function/TaskFlowTaskOf.js";

import TaskFlowTypeOf from "../../Function/TaskFlowTypeOf.js";

import TaskFlowProvideTasks from "./TaskFlowProvideTasks.js";

/** Handles `ExtHostTaskService$getTaskExecution` and its aliases. */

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

	const Provider = TaskFlowProviderForType(Providers, TaskFlowTypeOf(Task));

	const KnownID = TaskFlowIDOf(Task, Options.runId ?? Options.RunId);

	if (!KnownID && Provider) {
		const Provided = await TaskFlowProvideTasks(
			State,

			[Provider],
		);

		const Name = Task?.name ?? Task?.definition?.name;

		const Match = Provided.find((Candidate: any) => {
			const CandidateID = TaskFlowIDOf(Candidate);

			if (CandidateID && CandidateID === KnownID) return true;

			return Boolean(
				Name &&
				(Candidate?.name ?? Candidate?.definition?.name) === Name,
			);
		});

		if (Match) {
			const ID = TaskFlowIDOf(Match) || TaskFlowIDOf(Task);

			return {
				id: ID,

				task: { ...Task, ...Match, _id: ID },
			};
		}
	}

	if (!KnownID) {
		const Stored = TaskMirrorFindByName(
			State,

			Task?.name ?? Task?.definition?.name,
		);

		if (Stored) {
			const ID = TaskFlowIDOf(Stored);

			if (ID) {
				return { id: ID, task: { ...Task, ...Stored, _id: ID } };
			}
		}
	}

	const ExecutionID = KnownID || TaskFlowIDOf(Task);

	if (!ExecutionID) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	return { id: ExecutionID, task: { ...Task, _id: ExecutionID } };
};
