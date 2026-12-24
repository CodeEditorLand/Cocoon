/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptModelLanguageChanged.ts: AcceptModelLanguageChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptModelLanguageChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentUriOf from "../../Function/DocumentUriOf.js";

import DocumentStringMetadataOf from "./DocumentStringMetadataOf.js";

/** Handles `$acceptModelLanguageChanged` and its ext-host alias. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,) => {
	const Uri = DocumentUriOf(Payload, Method);

	const LanguageId = DocumentStringMetadataOf(
		Payload,

		Method,

		["languageId", "newLanguageId", "languageIdentifier", "language"],

		"languageId",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	// The ext host fires onDidRemoveDocument and onDidAddDocument around the
	// new language id; the mirror keeps the document and updates its language.
	await Documents.$acceptModelLanguageChanged(Uri, LanguageId);

	Mirror.LanguageId = LanguageId;

	return undefined;
});
