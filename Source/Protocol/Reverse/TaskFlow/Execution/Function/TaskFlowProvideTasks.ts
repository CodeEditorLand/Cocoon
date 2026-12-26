/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowProvideTasks.ts: TaskFlowProvideTasks.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowProvideTasks
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import type TaskFlowProviderRef from "../../../Contract/Interface/TaskFlowProviderRef.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import NoteTaskDTOs from "../../../Task/Function/NoteTaskDTOs.js";

import TaskFlowDTOsOf from "../../Function/TaskFlowDTOsOf.js";

import TaskFlowFailureText from "../../Function/TaskFlowFailureText.js";

import TaskFlowValidTypesOf from "../../Function/TaskFlowValidTypesOf.js";

/** Invokes `$provideTasks` for every selected provider and merges the DTOs. */

export default async (
	State: ReverseState,

	Providers: TaskFlowProviderRef[],

	FilterType?: string,
): Promise<any[]> => {

	const Selected = FilterType
		? Providers.filter(
				(Provider) => !Provider.Type || Provider.Type === FilterType,
			)

		: Providers;

	if (Selected.length === 0) return [];

	const ValidTypes = TaskFlowValidTypesOf(Providers);

	const ExtHostTask = ProxyOf(State, "ExtHostTask");

	const Tasks: any[] = [];

	let FirstError: unknown;

	for (const Provider of Selected) {
		try {
			Tasks.push(
				...TaskFlowDTOsOf(
					await ExtHostTask.$provideTasks(
						Provider.Handle,

						ValidTypes,
					),
				),
			);
		} catch (Failure) {
			if (FirstError === undefined) FirstError = Failure;
		}
	}

	if (FirstError !== undefined && Tasks.length === 0) {
		throw new gRPCError(
			gRPCStatus.Internal,

			`Cocoon:Reverse:TaskProviderFailed:fetchTasks:${TaskFlowFailureText(FirstError)}`,
		);
	}

	NoteTaskDTOs(State, Tasks);

	return Tasks;
};
