/**
 * # Cocoon/Source/Protocol/Reverse/UriOpener/Function/CanOpenUriArgs.ts: CanOpenUriArgs.
 *
 * @module Protocol/Reverse/UriOpener/Function/CanOpenUriArgs
 */

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import UriOpenerIdOf from "./UriOpenerIdOf.js";

import UriOpenerUriOf from "./UriOpenerUriOf.js";

/** Builds the `$canOpenUri` argument list. */

export default (Payload: any): unknown[] => {
	return [
		UriOpenerIdOf(Payload, "ExtHostUriOpeners$canOpenUri"),

		UriOpenerUriOf(Payload, "ExtHostUriOpeners$canOpenUri"),

		CancellationTokenStub,
	];
};
