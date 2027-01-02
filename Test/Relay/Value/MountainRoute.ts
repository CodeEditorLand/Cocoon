/**
 * # Cocoon/Test/Relay/Value/MountainRoute.ts: explicit Mountain reply-route fixture for the Relay transport tests.
 *
 * @module Test/Relay/Value/MountainRoute
 */

import { CreateReplyRoute } from "../../../Source/Protocol/Reply/Interface/ReplyRoute.js";

/** Explicit Mountain reply-route fixture for the Relay transport tests. */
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
