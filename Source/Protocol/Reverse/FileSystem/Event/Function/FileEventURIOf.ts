/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Event/Function/FileEventURIOf.ts: FileEventURIOf.
 *
 * @module Protocol/Reverse/FileSystem/Event/Function/FileEventURIOf
 */

import { pathToFileURL } from "node:url";

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

/** Normalizes one raw file-event URI (string or component record). */

export default (Raw: any, Method: string): any => {
	let URI: any;

	if (typeof Raw === "string" && Raw.length > 0) {
		URI = NormalizeURI(
			/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(Raw)
				? Raw
				: pathToFileURL(Raw).href,
		);
	} else {
		URI = NormalizeURI(Raw);
	}

	if (
		!URI ||
		typeof URI.scheme !== "string" ||
		typeof URI.path !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingURI:${Method}`,
		);
	}

	return URI;
};
