/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowOptionsOf.ts: TaskFlowOptionsOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowOptionsOf
 */

/** Returns the options object of an execute/terminate payload. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) {
		const Second = Payload[1];

		return Second && typeof Second === "object" && !Array.isArray(Second)

			? Second
			: {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
};
