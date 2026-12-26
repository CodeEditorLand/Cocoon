/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowTaskOf.ts: TaskFlowTaskOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowTaskOf
 */

/** Unwraps the task DTO from `[task, options]` or `{ task, ... }`. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		if (!First || typeof First !== "object") return undefined;

		if (First.task && typeof First.task === "object") return First.task;

		return First;
	}

	if (Payload && typeof Payload === "object") {
		if (Payload.task && typeof Payload.task === "object") {
			return Payload.task;
		}

		return Payload;
	}

	return undefined;
};
