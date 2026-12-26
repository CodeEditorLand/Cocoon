/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/AddedDocumentOf.ts: AddedDocumentOf.
 *
 * @module Protocol/Reverse/Documents/Function/AddedDocumentOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import RequiredURIOf from "./RequiredURIOf.js";

/** Normalizes one `$acceptModelAdded` payload into a vanilla `addedDocuments` entry. */

export default (Payload: any, Method: string): any => {

	const Raw = Array.isArray(Payload) ? Payload[0] : Payload;

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDocument:${Method}`,
		);
	}

	const Uri = RequiredURIOf(
		Raw.uri ?? Raw.resource ?? Raw.uriComponents,

		Method,
	);

	const Lines = Array.isArray(Raw.lines)

		? Raw.lines.map((Each: any) => String(Each ?? ""))

		: typeof Raw.content === "string"
			? Raw.content.split(/\r\n|\r|\n/)

			: [];

	const Version =
		typeof Raw.versionId === "number"
			? Raw.versionId
			: typeof Raw.version === "number"
				? Raw.version
				: 1;

	return {
		EOL:
			typeof Raw.eol === "string"
				? Raw.eol
				: typeof Raw.EOL === "string"
					? Raw.EOL
					: "\n",

		encoding: typeof Raw.encoding === "string" ? Raw.encoding : "utf8",

		isDirty: Raw.isDirty === true,

		isReadonly: Raw.isReadonly === true,

		languageId:
			typeof Raw.languageId === "string"
				? Raw.languageId
				: typeof Raw.languageIdentifier === "string"
					? Raw.languageIdentifier
					: "plaintext",

		lines: Lines,

		uri: Uri,

		versionId: Version,
	};
};
