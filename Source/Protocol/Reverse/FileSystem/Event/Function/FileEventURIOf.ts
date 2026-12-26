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

	let Uri: any;

	if (typeof Raw === "string" && Raw.length > 0) {
		Uri = NormalizeURI(
			/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(Raw)
				? Raw
				: pathToFileURL(Raw).href,
		);
	} else {
		Uri = NormalizeURI(Raw);
	}

	if (
		!Uri ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};
