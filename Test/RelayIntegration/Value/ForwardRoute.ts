/**
 * # Cocoon/Test/RelayIntegration/Value/ForwardRoute.ts: explicit Mountain reply-route fixture for the Relay integration transport tests.
 *
 * @module Test/RelayIntegration/Value/ForwardRoute
 */

import { CreateReplyRoute } from "../../../Source/Protocol/Reply/Interface/ReplyRoute.js";

/** Explicit Mountain reply-route fixture for the Relay integration transport tests (production MainThread rows are stock-owned). */
export default CreateReplyRoute({
	Deferred: false,

	Method: "$executeCommand",

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "LookupMainThreadOwnership: test route",

	Register: false,

	Shape: "MainThreadCommandsShape",

	StockReply: "None",
});
