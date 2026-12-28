/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Function/CanOpenURIArgs.ts: CanOpenURIArgs.
 *
 * @module Protocol/Reverse/URIOpener/Function/CanOpenURIArgs
 */

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import URIOpenerIDOf from "./URIOpenerIDOf.js";

import URIOpenerURIOf from "./URIOpenerURIOf.js";

/** Builds the `$canOpenUri` argument list. */

export default (Payload: any): unknown[] => {

	return [
		URIOpenerIDOf(Payload, "ExtHostUriOpeners$canOpenUri"),

		URIOpenerURIOf(Payload, "ExtHostUriOpeners$canOpenUri"),

		CancellationTokenStub,
	];
};
