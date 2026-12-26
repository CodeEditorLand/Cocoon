/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/DocumentURIFromPayload.ts: DocumentURIFromPayload.
 *
 * @module Protocol/EditorFlow/Legacy/Function/DocumentURIFromPayload
 */

import NormalizeRequiredURI from "../../Normalize/Editor/Function/NormalizeRequiredURI.js";

/** Extracts a document URI from Mountain's array, object or bare-URI payloads. */

export default (Payload: any, Method: string): any => {

	let Raw: any;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		Raw =
			First && typeof First === "object" && !Array.isArray(First)

				? (First.uri ?? First.resource ?? First.uriComponents ?? First)

				: First;
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload.uri ?? Payload.resource ?? Payload.uriComponents ?? Payload;
	} else {
		Raw = Payload;
	}

	return NormalizeRequiredURI(Raw, Method);
};
