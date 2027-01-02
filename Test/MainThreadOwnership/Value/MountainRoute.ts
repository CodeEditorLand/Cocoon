/**
 * # Cocoon/Test/MainThreadOwnership/Value/MountainRoute.ts: explicit Mountain reply-route fixture for the MainThread ownership Relay forwarding tests.
 *
 * @module Test/MainThreadOwnership/Value/MountainRoute
 */

import { CreateReplyRoute } from "../../../Source/Protocol/Reply/Interface/ReplyRoute.js";

/** Explicit Mountain route fixture for the ownership-counter and Relay forwarding coverage. */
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
