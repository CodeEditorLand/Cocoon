/**
 * # Cocoon/Source/Protocol/Reply/Function/WithExtHostRequest.ts: runs a dispatch with an ambient ext-host request context.
 *
 * @module Protocol/Reply/Function/WithExtHostRequest
 */

import type { ExtHostRequestContext } from "../Interface/ExtHostRequestContext.js";

import ReplyState from "../Value/ReplyState.js";

/** Sets the current request for the synchronous dispatch and restores it in finally. */
export default <Result>(
	Context: ExtHostRequestContext,

	Action: () => Result,
): Result => {

	const Previous = ReplyState.Current;

	ReplyState.Current = Context;

	try {
		return Action();
	} finally {
		ReplyState.Current = Previous;
	}
};
