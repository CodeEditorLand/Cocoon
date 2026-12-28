/**
 * # Cocoon/Source/Protocol/Reply/Value/OwnedReplyRetentionMs.ts: retention bound for request IDs whose reply Cocoon owns.
 *
 * @module Protocol/Reply/Value/OwnedReplyRetentionMs
 */

/** How long a request ID stays tracked for dropping a duplicate renderer reply. */
const OwnedReplyRetentionMs = 600_000;

export default OwnedReplyRetentionMs;
