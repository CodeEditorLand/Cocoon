/**
 * # Cocoon/Source/Protocol/Reply/Function/PruneReplyState.ts: bounds request-ID tracking for duplicate renderer replies.
 *
 * @module Protocol/Reply/Function/PruneReplyState
 */

import OwnedReplyRetentionMs from "../Value/OwnedReplyRetentionMs.js";

import ReplyState from "../Value/ReplyState.js";

const MaxOwnedRequests = 8192;

const MaxFoldedRequests = 4096;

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

	if (ReplyState.Forwarded.size > 4096) {
		ReplyState.Forwarded.clear();
	}

	// A folded-request entry is only useful while its base request is still
	// waiting for the renderer reply; drop entries whose base already settled.
	for (const BaseRequestID of [...ReplyState.Folded.keys()]) {
		if (!ReplyState.Pending.has(BaseRequestID)) {
			ReplyState.Folded.delete(BaseRequestID);
		}
	}

	if (ReplyState.Folded.size > MaxFoldedRequests) {
		const Excess = ReplyState.Folded.size - MaxFoldedRequests;

		let Removed = 0;

		for (const BaseRequestID of ReplyState.Folded.keys()) {
			ReplyState.Folded.delete(BaseRequestID);

			Removed += 1;

			if (Removed >= Excess) break;
		}
	}
};
