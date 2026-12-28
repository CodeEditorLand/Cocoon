/**
 * # Cocoon/Source/Protocol/Reply/Function/PruneReplyState.ts: bounds request-ID tracking for duplicate renderer replies.
 *
 * @module Protocol/Reply/Function/PruneReplyState
 */

import OwnedReplyRetentionMs from "../Value/OwnedReplyRetentionMs.js";

import ReplyState from "../Value/ReplyState.js";

const MaxOwnedRequests = 8192;

const MaxForwardedReplies = 4096;

/** Removes expired request IDs and caps the tracking maps. */
export default (): void => {

	const Now = ReplyState.Clock.Uptime();

	for (const [RequestID, Created] of ReplyState.Owned) {
		if (Now - Created > OwnedReplyRetentionMs) {
			ReplyState.Owned.delete(RequestID);
		}
	}

	if (ReplyState.Owned.size > MaxOwnedRequests) {
		const Excess = ReplyState.Owned.size - MaxOwnedRequests;

		let Removed = 0;

		for (const RequestID of ReplyState.Owned.keys()) {
			ReplyState.Owned.delete(RequestID);

			Removed += 1;

			if (Removed >= Excess) break;
		}
	}

	if (ReplyState.Forwarded.size > MaxForwardedReplies) {
		ReplyState.Forwarded.clear();
	}
};
