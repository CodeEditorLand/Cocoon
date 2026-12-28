/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSURIOf.ts: FSURIOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSURIOf
 */

import RequiredURIOf from "../../../Documents/Function/RequiredURIOf.js";

/** Extracts a URI field (`resource`, `uri`, `oldUri`, `newUri`) from a payload. */

export default (
	Payload: any,

	Keys: string[],

	Method: string,
): any => {

	const Record =
		Array.isArray(Payload) && Payload[0] && typeof Payload[0] === "object"
			? Payload[0]
			: Payload;

	let Raw: any;

	for (const Key of Keys) {
		if (Record && typeof Record === "object" && Record[Key] !== undefined) {
			Raw = Record[Key];

			break;
		}
	}

	return RequiredURIOf(Raw, Method);
};
