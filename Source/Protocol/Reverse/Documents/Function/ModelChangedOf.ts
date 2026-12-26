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
): { Uri: any; Event: any } => {

	let UriRaw: any;

	let Event: any;

	if (Array.isArray(Payload)) {
		UriRaw = Payload[0];

		Event = Payload[1] ?? {};
	} else if (Payload && typeof Payload === "object") {
		UriRaw = Payload.uri ?? Payload.resource ?? Payload.uriComponents;

		Event = Payload.event ?? Payload;
	} else {
		UriRaw = Payload;

		Event = {};
	}

	return {
		Event:
			Event && typeof Event === "object" && !Array.isArray(Event)

				? Event
				: {},

		Uri: RequiredURIOf(UriRaw, Method),
	};
};
