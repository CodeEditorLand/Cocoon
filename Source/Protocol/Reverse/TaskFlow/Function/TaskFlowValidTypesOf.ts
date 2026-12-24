/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowValidTypesOf.ts: TaskFlowValidTypesOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowValidTypesOf
 */

import type TaskFlowProviderRef from "../../Contract/Interface/TaskFlowProviderRef.js";

/** Builds the `validTypes` map passed to `$provideTasks`. */

export default (
	Providers: TaskFlowProviderRef[],): Record<string, boolean> => {
	const Valid: Record<string, boolean> = {
		process: true,

		shell: true,
	};

	for (const Provider of Providers) {
		if (Provider.Type) Valid[Provider.Type] = true;
	}

	return Valid;
};
