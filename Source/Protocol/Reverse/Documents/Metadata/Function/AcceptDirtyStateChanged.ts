/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptDirtyStateChanged.ts: AcceptDirtyStateChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptDirtyStateChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentUriOf from "../../Function/DocumentUriOf.js";

import DocumentBooleanMetadataOf from "./DocumentBooleanMetadataOf.js";

/** Handles `$acceptDirtyStateChanged` and its ext-host alias. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,) => {
	const Uri = DocumentUriOf(Payload, Method);

	const IsDirty = DocumentBooleanMetadataOf(
		Payload,

		Method,

		["isDirty", "dirty"],

		"isDirty",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	const Documents = ProxyOf(State, "ExtHostDocuments");

	await Documents.$acceptDirtyStateChanged(Uri, IsDirty);

	Mirror.IsDirty = IsDirty;

	return undefined;
});
