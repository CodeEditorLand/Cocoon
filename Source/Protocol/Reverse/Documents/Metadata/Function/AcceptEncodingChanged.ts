/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptEncodingChanged.ts: AcceptEncodingChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptEncodingChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentUriOf from "../../Function/DocumentUriOf.js";

import DocumentStringMetadataOf from "./DocumentStringMetadataOf.js";

/** Handles `$acceptEncodingChanged` and its ext-host alias. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,) => {
	const Uri = DocumentUriOf(Payload, Method);

	const Encoding = DocumentStringMetadataOf(
		Payload,

		Method,

		["encoding", "encodingId"],

		"encoding",
	);

	DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptEncodingChanged(Uri, Encoding);

	return undefined;
});
