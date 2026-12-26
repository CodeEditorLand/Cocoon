/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptModelLanguageChanged.ts: AcceptModelLanguageChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptModelLanguageChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentURIOf from "../../Function/DocumentURIOf.js";

import DocumentStringMetadataOf from "./DocumentStringMetadataOf.js";

/** Handles `$acceptModelLanguageChanged` and its ext-host alias. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
) => {

	const Uri = DocumentURIOf(Payload, Method);

	const LanguageID = DocumentStringMetadataOf(
		Payload,

		Method,

		["languageId", "newLanguageId", "languageIdentifier", "language"],

		"languageId",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	// The ext host fires onDidRemoveDocument and onDidAddDocument around the
	// new language id; the mirror keeps the document and updates its language.
	await ProxyOf(State, "ExtHostDocuments").$acceptModelLanguageChanged(
		Uri,

		LanguageID,
	);

	Mirror.LanguageID = LanguageID;

	return undefined;
};
