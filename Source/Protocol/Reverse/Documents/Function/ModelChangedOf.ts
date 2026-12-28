/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/ModelChangedOf.ts: ModelChangedOf.
 *
 * @module Protocol/Reverse/Documents/Function/ModelChangedOf
 */

import RequiredURIOf from "./RequiredURIOf.js";

/** Extracts the URI and event body from a `$acceptModelChanged` payload. */

export default (
	Payload: any,

	Method: string,
): { URI: any; Event: any } => {

	let URIRaw: any;

	let Event: any;

	if (Array.isArray(Payload)) {
		URIRaw = Payload[0];

		Event = Payload[1] ?? {};
	} else if (Payload && typeof Payload === "object") {
		URIRaw = Payload.uri ?? Payload.resource ?? Payload.uriComponents;

		Event = Payload.event ?? Payload;
	} else {
		URIRaw = Payload;

		Event = {};
	}

	return {
		Event:
			Event && typeof Event === "object" && !Array.isArray(Event)

				? Event
				: {},

		URI: RequiredURIOf(URIRaw, Method),
	};
};
