/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptReadonlyStateChanged.ts: AcceptReadonlyStateChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptReadonlyStateChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentUriOf from "../../Function/DocumentUriOf.js";

import DocumentBooleanMetadataOf from "./DocumentBooleanMetadataOf.js";

/** Handles `$acceptReadonlyStateChanged` and its ext-host alias. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,) => {
	const Uri = DocumentUriOf(Payload, Method);

	const IsReadonly = DocumentBooleanMetadataOf(
		Payload,

		Method,

		["isReadonly", "isReadOnly", "readonly"],

		"isReadonly",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptReadonlyStateChanged(Uri, IsReadonly);

	Mirror.IsReadonly = IsReadonly;

	return undefined;
});
