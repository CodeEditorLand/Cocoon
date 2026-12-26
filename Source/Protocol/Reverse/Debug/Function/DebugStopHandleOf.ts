/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugStopHandleOf.ts: DebugStopHandleOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugStopHandleOf
 */

import DebugHandleOf from "./DebugHandleOf.js";

/** Extracts the numeric adapter handle for `$stopDASession`. */

export default (Payload: any, Method: string): number => {

	return DebugHandleOf(
		Array.isArray(Payload)
			? Payload[0]
			: (Payload?.debugAdapterHandle ?? Payload?.handle ?? Payload),

		Method,
	);
};
