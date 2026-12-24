/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/ResolveTaskArgsOf.ts: ResolveTaskArgsOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/ResolveTaskArgsOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

import LowFrequencyHandleOf from "./LowFrequencyHandleOf.js";

/** Normalizes the `$resolveTask` handle and task DTO. */

export default (Payload: any): any[] => {
	const Handle = LowFrequencyHandleOf(
		LowFrequencyArgumentOf(Payload, 0, "handle") ??
			LowFrequencyArgumentOf(Payload, 0, "providerHandle"),
	);

	const Task =
		LowFrequencyArgumentOf(Payload, 1, "task") ??
		LowFrequencyArgumentOf(Payload, 1, "taskDTO") ??
		(Array.isArray(Payload) ? Payload[1] : Payload?.task);

	return [Handle, Task];
};
