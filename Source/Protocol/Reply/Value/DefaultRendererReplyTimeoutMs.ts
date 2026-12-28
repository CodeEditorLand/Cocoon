/**
 * # Cocoon/Source/Protocol/Reply/Value/DefaultRendererReplyTimeoutMs.ts: default bound for a renderer reply wait.
 *
 * @module Protocol/Reply/Value/DefaultRendererReplyTimeoutMs
 */

/**
 * Default budget for a renderer-reply-only MainThread call.
 *
 * The former deferred actor never settled; a missing renderer actor now
 * surfaces `common.transport.timeout` after this bounded wait. Tests inject a
 * shorter timeout through `ResetReplyRouting`.
 */
const DefaultRendererReplyTimeoutMs = 300_000;

export default DefaultRendererReplyTimeoutMs;
