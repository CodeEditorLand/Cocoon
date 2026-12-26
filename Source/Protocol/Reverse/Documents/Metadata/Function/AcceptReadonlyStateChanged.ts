/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/AcceptReadonlyStateChanged.ts: AcceptReadonlyStateChanged.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/AcceptReadonlyStateChanged
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import DocumentMirrorOf from "../../Function/DocumentMirrorOf.js";

import DocumentURIOf from "../../Function/DocumentURIOf.js";

import DocumentBooleanMetadataOf from "./DocumentBooleanMetadataOf.js";

/** Handles `$acceptReadonlyStateChanged` and its ext-host alias. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
) => {

	const Uri = DocumentURIOf(Payload, Method);

	const IsReadonly = DocumentBooleanMetadataOf(
		Payload,

		Method,

		["isReadonly", "isReadOnly", "readonly"],

		"isReadonly",
	);

	const Mirror = DocumentMirrorOf(State, Uri, Method);

	await ProxyOf(State, "ExtHostDocuments").$acceptReadonlyStateChanged(
		Uri,

		IsReadonly,
	);

	Mirror.IsReadonly = IsReadonly;

	return undefined;
};
