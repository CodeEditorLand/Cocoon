/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowDTOsOf.ts: TaskFlowDTOsOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowDTOsOf
 */

/** Extracts task DTOs from `$provideTasks`'s `{tasks, extension}` reply. */

export default (Result: any): any[] => {

	if (Array.isArray(Result)) return Result;

	if (Result && Array.isArray(Result.tasks)) return Result.tasks;

	if (Result && Result.task && typeof Result.task === "object") {
		return [Result.task];
	}

	return [];
};
