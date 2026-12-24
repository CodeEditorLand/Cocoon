/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowGetExecution.ts: TaskFlowGetExecution.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowGetExecution
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import NoteTaskProvider from "../../../Task/Function/NoteTaskProvider.js";

import TaskMirrorFindByName from "../../../Task/Function/TaskMirrorFindByName.js";

import TaskFlowIdOf from "../../Function/TaskFlowIdOf.js";

import TaskFlowOptionsOf from "../../Function/TaskFlowOptionsOf.js";

import TaskFlowProviderForType from "../../Function/TaskFlowProviderForType.js";

import TaskFlowProvidersOf from "../../Function/TaskFlowProvidersOf.js";

import TaskFlowTaskOf from "../../Function/TaskFlowTaskOf.js";

import TaskFlowTypeOf from "../../Function/TaskFlowTypeOf.js";

import TaskFlowProvideTasks from "./TaskFlowProvideTasks.js";

/** Handles `ExtHostTaskService$getTaskExecution` and its aliases. */

export default (async (
	State: ReverseState,

	Payload: any,

	Method: string,): Promise<any> => {
	const Task = TaskFlowTaskOf(Payload);

	if (!Task || typeof Task !== "object") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTask:${Method}`,
		);
	}

	const Options = TaskFlowOptionsOf(Payload);

	const Providers = TaskFlowProvidersOf(Payload);

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

	const Type = TaskFlowTypeOf(Task);

	const Provider = TaskFlowProviderForType(Providers, Type);

	const KnownId = TaskFlowIdOf(Task, Options.runId ?? Options.RunId);

	if (!KnownId && Provider) {
		const Provided = await TaskFlowProvideTasks(
			State,

			[Provider],
		);

		const Name = Task?.name ?? Task?.definition?.name;

		const Match = Provided.find((Candidate: any) => {
			const CandidateId = TaskFlowIdOf(Candidate);

			if (CandidateId && CandidateId === KnownId) return true;

			const CandidateName =
				Candidate?.name ?? Candidate?.definition?.name;

			return Boolean(Name && CandidateName === Name);
		});

		if (Match) {
			const Id = TaskFlowIdOf(Match) || TaskFlowIdOf(Task);

			return {
				id: Id,

				task: { ...Task, ...Match, _id: Id },
			};
		}
	}

	if (!KnownId) {
		const Stored = TaskMirrorFindByName(
			State,

			Task?.name ?? Task?.definition?.name,
		);

		if (Stored) {
			const Id = TaskFlowIdOf(Stored);

			if (Id) {
				return { id: Id, task: { ...Task, ...Stored, _id: Id } };
			}
		}
	}

	const ExecutionId = KnownId || TaskFlowIdOf(Task);

	if (!ExecutionId) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTaskId:${Method}`,
		);
	}

	return { id: ExecutionId, task: { ...Task, _id: ExecutionId } };
});
