/**
 * # Cocoon/Test/Latency/Value/MountainRoute.ts: explicit Mountain reply-route fixture for the Relay transport latency measure.
 *
 * @module Test/Latency/Value/MountainRoute
 */

import { CreateReplyRoute } from "../../../Source/Protocol/Reply/Interface/ReplyRoute.js";

/** Explicit Mountain route fixture for transport latency measurement. */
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
