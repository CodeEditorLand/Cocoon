/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugCustomEventOf.ts: DebugCustomEventOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugCustomEventOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import DebugSessionDTOOf from "./DebugSessionDTOOf.js";

/** Extracts `[sessionDto, { event, body }]` for a custom debug-session event. */

export default (
	Payload: any,

	Method: string,
): { Event: any; Session: any } => {

	let SessionRaw: any;

	let EventRaw: any;

	let BodyRaw: any;

	if (Array.isArray(Payload)) {
		SessionRaw = Payload[0];

		EventRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		SessionRaw = Payload.sessionDto ?? Payload.session;

		EventRaw = Payload.event;

		BodyRaw = Payload.body;
	}

	let EventName = "";

	let Body = BodyRaw;

	if (EventRaw && typeof EventRaw === "object" && !Array.isArray(EventRaw)) {
		EventName = typeof EventRaw.event === "string" ? EventRaw.event : "";

		Body = EventRaw.body;
	} else if (typeof EventRaw === "string") {
		EventName = EventRaw;
	}

	if (EventName.length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDebugEvent:${Method}`,
		);
	}

	return {
		Event: { body: Body, event: EventName },

		Session: DebugSessionDTOOf(SessionRaw, Method),
	};
};
