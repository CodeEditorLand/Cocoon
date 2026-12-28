/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowTypeOf.ts: TaskFlowTypeOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowTypeOf
 */

/** Returns the task type from a task or handle DTO. */

export default (Task: any): string => {

	const Type =
		Task?.definition?.type ?? Task?.type ?? Task?.task?.definition?.type;

	return typeof Type === "string" ? Type : "";
};
