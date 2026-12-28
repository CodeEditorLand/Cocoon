/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/DocumentMetadataRoutes.ts: DocumentMetadataRoutes.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/DocumentMetadataRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import AcceptDirtyStateChanged from "./AcceptDirtyStateChanged.js";

import AcceptEncodingChanged from "./AcceptEncodingChanged.js";

import AcceptModelLanguageChanged from "./AcceptModelLanguageChanged.js";

import AcceptReadonlyStateChanged from "./AcceptReadonlyStateChanged.js";

/** Builds the document metadata notification routes and their aliases. */

export default (): Record<string, ReverseRoute> => {

	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Method: string,

		Proxy: string,

		Run: (
			Payload: any,

			State: ReverseState,

			Method: string,
		) => Promise<unknown>,
	): void => {
		const Route: ReverseRoute = {
			Kind: "Notification",

			Proxy,

			Run: (Payload: any, State: ReverseState) =>
				Run(Payload, State, Method),

			Shape: "ExtHostDocuments",
		};

		Routes[Method] = Route;

		Routes[`ExtHostDocuments$${Method.slice(1)}`] = Route;
	};

	Add(
		"$acceptModelLanguageChanged",

		"$acceptModelLanguageChanged",

		AcceptModelLanguageChanged,
	);

	Add(
		"$acceptDirtyStateChanged",

		"$acceptDirtyStateChanged",

		AcceptDirtyStateChanged,
	);

	Add(
		"$acceptReadonlyStateChanged",

		"$acceptReadonlyStateChanged",

		AcceptReadonlyStateChanged,
	);

	Add(
		"$acceptEncodingChanged",

		"$acceptEncodingChanged",

		AcceptEncodingChanged,
	);

	return Routes;
};
