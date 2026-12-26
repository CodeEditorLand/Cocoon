/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowIDOf.ts: TaskFlowIDOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowIDOf
 */

/** Extracts a stable task/execution id as a string. */

export default (Task: any, Fallback?: any): string => {

	const Raw =
		Task?._id ?? Task?.id ?? Task?.taskId ?? Task?.executionId ?? Fallback;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return `task-${Raw}`;
	}

	return "";
};
