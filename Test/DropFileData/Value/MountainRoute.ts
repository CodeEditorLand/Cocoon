/**
 * # Cocoon/Test/DropFileData/Value/MountainRoute.ts: explicit Mountain reply-route fixture for the Relay drop-file codec test.
 *
 * @module Test/DropFileData/Value/MountainRoute
 */

import { CreateReplyRoute } from "../../../Source/Protocol/Reply/Interface/ReplyRoute.js";

/** Explicit Mountain route fixture for the Relay drop-file codec test. */
export default CreateReplyRoute({
	Deferred: false,

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "test: explicit Mountain route for Relay transport",

	Register: false,

	StockReply: "None",
});
