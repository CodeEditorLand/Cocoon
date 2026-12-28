/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Event/Function/FileEventURIOf.ts: FileEventURIOf.
 *
 * @module Protocol/Reverse/FileSystem/Event/Function/FileEventURIOf
 */

import { pathToFileURL } from "node:url";

import RequiredURIOf from "../../../Documents/Function/RequiredURIOf.js";

/** Normalizes one raw file-event URI (string or component record). */

export default (Raw: any, Method: string): any => {

	const Value =
		typeof Raw === "string" && Raw.length > 0
			? /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(Raw)

				? Raw
				: pathToFileURL(Raw).href
			: Raw;

	return RequiredURIOf(Value, Method);
};
