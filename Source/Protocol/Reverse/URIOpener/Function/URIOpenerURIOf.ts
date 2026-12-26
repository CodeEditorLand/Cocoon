/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Function/URIOpenerURIOf.ts: URIOpenerURIOf.
 *
 * @module Protocol/Reverse/URIOpener/Function/URIOpenerURIOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

/** Extracts and normalizes the URI of a `$canOpenUri` payload. */

export default (Payload: any, Method: string): any => {

	let Raw: any;

	if (Array.isArray(Payload)) {
		Raw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload.uriComponents ??
			Payload.uri ??
			Payload.sourceUri ??
			Payload.resource ??
			Payload.resolvedUri ??
			Payload.url;

		if (
			Raw === undefined &&
			(typeof Payload.scheme === "string" ||
				typeof Payload.href === "string" ||
				typeof Payload.external === "string" ||
				typeof Payload.path === "string")
		) {
			Raw = Payload;
		}
	} else {
		Raw = Payload;
	}

	if (Raw === undefined || Raw === null || Raw === "") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return NormalizeURI(Raw);
};
