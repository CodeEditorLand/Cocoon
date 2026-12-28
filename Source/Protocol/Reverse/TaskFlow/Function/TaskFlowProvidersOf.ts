/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowProvidersOf.ts: TaskFlowProvidersOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowProvidersOf
 */

import { TaskProviderEntries } from "../../../Relay.js";

import type TaskFlowProviderRef from "../../Contract/Interface/TaskFlowProviderRef.js";

import TaskFlowProviderOf from "./TaskFlowProviderOf.js";

/** Resolves the provider list from a payload, then from Relay capture. */

export default (Payload: any): TaskFlowProviderRef[] => {

	let Raw: any;

	if (Array.isArray(Payload)) {
		const Second = Payload[1];

		Raw = Array.isArray(Second) ? Second : Second?.providers;
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.providers;

		if (Raw === undefined && Payload.handle !== undefined) {
			Raw = [Payload];
		}
	}

	const Listed = (Array.isArray(Raw) ? Raw : [])
		.map(TaskFlowProviderOf)
		.filter(Boolean) as TaskFlowProviderRef[];

	const Captured: TaskFlowProviderRef[] = TaskProviderEntries().map(
		(Entry) => ({
			Handle: Entry.Handle,

			Type: Entry.Type,
		}),
	);

	if (Listed.length === 0) return Captured;

	const Merged = new Map<number, TaskFlowProviderRef>();

	for (const Provider of Captured) Merged.set(Provider.Handle, Provider);

	for (const Provider of Listed) Merged.set(Provider.Handle, Provider);

	return [...Merged.values()];
};
