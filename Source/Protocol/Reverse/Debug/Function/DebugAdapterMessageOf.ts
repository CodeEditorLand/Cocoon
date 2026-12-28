/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugAdapterMessageOf.ts: DebugAdapterMessageOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugAdapterMessageOf
 */

import DebugHandleOf from "./DebugHandleOf.js";

/** Extracts the numeric handle and DAP message from debug-frame payloads. */

export default (
	Payload: any,

	Method: string,
): { Handle: number; Message: any } => {

	let HandleRaw: any;

	let Message: any;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		if (
			First &&
			typeof First === "object" &&
			!Array.isArray(First) &&
			(First.request || First.message)
		) {
			HandleRaw =
				First.handle ??
				First.debugAdapterHandle ??
				Payload[1] ??
				Payload[2];

			Message = First.request ?? First.message;
		} else {
			HandleRaw = Payload[0];

			Message = Payload[1];
		}
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.debugAdapterHandle ?? Payload.handle;

		Message = Payload.request ?? Payload.message;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	return {
		Handle,

		Message: Message && typeof Message === "object" ? Message : {},
	};
};
