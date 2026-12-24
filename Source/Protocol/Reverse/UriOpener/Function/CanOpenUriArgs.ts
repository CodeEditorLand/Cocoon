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
	const Id = UriOpenerIdOf(Payload, "ExtHostUriOpeners$canOpenUri");

	const Uri = UriOpenerUriOf(Payload, "ExtHostUriOpeners$canOpenUri");

	return [Id, Uri, CancellationTokenStub];
};
