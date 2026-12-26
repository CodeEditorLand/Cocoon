/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugSessionArgumentsOf.ts: DebugSessionArgumentsOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugSessionArgumentsOf
 */

import DebugHandleOf from "./DebugHandleOf.js";

import DebugSessionDTOOf from "./DebugSessionDTOOf.js";

/**
 * Extracts `[handle, sessionDto]` for the debug adapter factory / session
 * reverse calls (`$provideDebugAdapter`, `$startDASession`).
 */

export default (
	Payload: any,

	Method: string,
): { Handle: number; Session: any } => {

	let HandleRaw: any;

	let SessionRaw: any;

	if (Array.isArray(Payload)) {
		HandleRaw = Payload[0];

		SessionRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		HandleRaw =
			Payload.adapterFactoryHandle ??
			Payload.debugAdapterHandle ??
			Payload.handle;

		SessionRaw = Payload.sessionDto ?? Payload.session;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	const Session = DebugSessionDTOOf(SessionRaw, Method);

	return { Handle, Session };
};
