/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Event/Function/FileEventUriOf.ts: FileEventUriOf.
 *
 * @module Protocol/Reverse/FileSystem/Event/Function/FileEventUriOf
 */

import { pathToFileURL } from "node:url";

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

/** Normalizes one raw file-event URI (string or component record). */

export default (Raw: any, Method: string): any => {
	let Uri: any;

	if (typeof Raw === "string" && Raw.length > 0) {
		const IsUrl = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(Raw);

		Uri = NormalizeUri(IsUrl ? Raw : pathToFileURL(Raw).href);
	} else {
		Uri = NormalizeUri(Raw);
	}

	if (
		!Uri ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};
