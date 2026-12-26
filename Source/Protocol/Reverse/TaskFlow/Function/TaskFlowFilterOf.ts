/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowFilterOf.ts: TaskFlowFilterOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowFilterOf
 */

/** Returns the filter of a fetch payload. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) return Payload[0];

	if (Payload && typeof Payload === "object") {
		return Payload.filter ?? Payload.Filter;
	}

	return undefined;
};
