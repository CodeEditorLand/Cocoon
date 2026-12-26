/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptEncodingChanged.ts: AcceptEncodingChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptEncodingChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentURIOf from "../../Function/DocumentURIOf.js";

import DocumentStringMetadataOf from "./DocumentStringMetadataOf.js";

/** Handles `$acceptEncodingChanged` and its ext-host alias. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
) => {

	const Uri = DocumentURIOf(Payload, Method);

	const Encoding = DocumentStringMetadataOf(
		Payload,

		Method,

		["encoding", "encodingId"],

		"encoding",
	);

	DocumentMirrorOf(State, Uri, Method);

	await ProxyOf(State, "ExtHostDocuments").$acceptEncodingChanged(
		Uri,

		Encoding,
	);

	return undefined;
};
