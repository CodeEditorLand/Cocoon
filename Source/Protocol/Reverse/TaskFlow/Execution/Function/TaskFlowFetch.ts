/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowFetch.ts: TaskFlowFetch.
 *
 * @module Protocol/Reverse/TaskFlow/Execution/Function/TaskFlowFetch
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import NoteTaskDtos from "../../../Task/Function/NoteTaskDtos.js";

import NoteTaskProvider from "../../../Task/Function/NoteTaskProvider.js";

import TaskFlowDtosOf from "../../Function/TaskFlowDtosOf.js";

import TaskFlowFilterOf from "../../Function/TaskFlowFilterOf.js";

import TaskFlowProvidersOf from "../../Function/TaskFlowProvidersOf.js";

import TaskFlowProvideTasks from "./TaskFlowProvideTasks.js";

/** Handles `ExtHostTaskService$fetchTasks` and its vanilla aliases. */

export default (async (
	State: ReverseState,

	Payload: any,

	_Method: string,): Promise<any[]> => {
	const DirectHandle = Array.isArray(Payload) ? Payload[0] : Payload?.handle;

	const DirectValidTypes = Array.isArray(Payload)
		? Payload[1]
		: Payload?.validTypes;

	if (
		DirectHandle !== undefined &&
		DirectHandle !== null &&
		DirectValidTypes &&
		typeof DirectValidTypes === "object" &&
		!Array.isArray(DirectValidTypes) &&
		DirectValidTypes.providers === undefined
	) {
		const Handle = Number(DirectHandle);

		if (Number.isFinite(Handle)) {
			const ExtHostTask = ProxyOf(State, "ExtHostTask");

			const Result = await ExtHostTask.$provideTasks(
				Handle,

				DirectValidTypes,
			);

			const Dtos = TaskFlowDtosOf(Result);

			NoteTaskDtos(State, Dtos);

			return Dtos;
		}
	}

	const Providers = TaskFlowProvidersOf(Payload);

	for (const Provider of Providers) NoteTaskProvider(State, Provider);

	const Filter = TaskFlowFilterOf(Payload);

	const FilterType =
		typeof Filter?.type === "string" && Filter.type.length > 0
			? Filter.type
			: undefined;

	if (Providers.length === 0) {
		// No extension provider is registered: an empty task list is the
		// honest answer (the local shell/process path is Mountain's own).
		return [];
	}

	return TaskFlowProvideTasks(State, Providers, FilterType);
});
