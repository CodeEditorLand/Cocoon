/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/DocumentBooleanMetadataOf.ts: DocumentBooleanMetadataOf.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/DocumentBooleanMetadataOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import DocumentMetadataValueOf from "./DocumentMetadataValueOf.js";

/** Extracts a required boolean document-metadata argument. */

export default (
	Payload: any,

	Method: string,

	Keys: string[],

	Label: string,
): boolean => {

	const Raw = DocumentMetadataValueOf(Payload, Keys);

	if (typeof Raw === "boolean") return Raw;

	if (Raw === 0 || Raw === 1) return Raw === 1;

	if (Raw === "true") return true;

	if (Raw === "false") return false;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingArgument:${Method}:${Label}`,
	);
};
