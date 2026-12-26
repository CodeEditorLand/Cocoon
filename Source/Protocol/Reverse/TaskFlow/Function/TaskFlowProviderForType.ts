/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowProviderForType.ts: TaskFlowProviderForType.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowProviderForType
 */

import type TaskFlowProviderRef from "../../Contract/Interface/TaskFlowProviderRef.js";

/** Finds the provider that owns a task type. */

export default (
	Providers: TaskFlowProviderRef[],

	Type: string,
): TaskFlowProviderRef | undefined => {

	if (Type) {
		const Match = Providers.find((Provider) => Provider.Type === Type);

		if (Match) return Match;
	}

	return undefined;
};
