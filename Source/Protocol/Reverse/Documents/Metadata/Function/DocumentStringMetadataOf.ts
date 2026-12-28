/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/DocumentStringMetadataOf.ts: DocumentStringMetadataOf.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/DocumentStringMetadataOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import DocumentMetadataValueOf from "./DocumentMetadataValueOf.js";

/** Extracts a required non-empty string document-metadata argument. */

export default (
	Payload: any,

	Method: string,

	Keys: string[],

	Label: string,
): string => {

	const Raw = DocumentMetadataValueOf(Payload, Keys);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingArgument:${Method}:${Label}`,
	);
};
