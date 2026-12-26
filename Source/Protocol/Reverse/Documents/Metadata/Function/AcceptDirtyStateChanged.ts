/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptDirtyStateChanged.ts: AcceptDirtyStateChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptDirtyStateChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentURIOf from "../../Function/DocumentURIOf.js";

import DocumentBooleanMetadataOf from "./DocumentBooleanMetadataOf.js";

/** Handles `$acceptDirtyStateChanged` and its ext-host alias. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
) => {

	const Uri = DocumentURIOf(Payload, Method);

	const IsDirty = DocumentBooleanMetadataOf(
		Payload,

		Method,

		["isDirty", "dirty"],

		"isDirty",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	await ProxyOf(State, "ExtHostDocuments").$acceptDirtyStateChanged(
		Uri,

		IsDirty,
	);

	Mirror.IsDirty = IsDirty;

	return undefined;
};
