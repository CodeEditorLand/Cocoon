/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/Limits: static flow-control bounds for one Relay endpoint.
 *
 * @module Protocol/Relay/Function/Flow/Limits
 */

/**
 * Compile-time bounds for the Relay HTTP/2 flow controller.
 *
 * - `MaxInFlight`: HTTP/2 streams open at once per endpoint. Kept well below
 *   the server's `SETTINGS_MAX_CONCURRENT_STREAMS` so nghttp2 never has to
 *   queue or reset streams under a decoration/SCM burst.
 * - `MaxQueued`: pending requests waiting for a stream slot (tail-coalesced
 *   requests share one slot).
 * - `MaxQueuedBytes`: pending parameter bytes waiting for a stream slot.
 * - `MaxAttempts`: total attempts for an idempotent request whose stream was
 *   reset by transport-level backpressure (`ENHANCE_YOUR_CALM`, GOAWAY,
 *   REFUSED_STREAM, session error).
 * - `RetryBaseDelayMs` / `RetryMaxDelayMs`: exponential backoff bounds for
 *   those retries, resolved from the authored `Relay.RetryBase` /
 *   `Relay.RetryCap` operation-class rows.
 * - The authored operation-class table has no attempts column, so
 *   `MaxAttempts` remains an explicit baseline exception in
 *   `Validate/Check/Readiness_Literals.rs`.
 */
import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

const Limits = {

	MaxAttempts: 3,

	MaxInFlight: 32,

	MaxQueued: 8192,

	MaxQueuedBytes: 32 * 1024 * 1024,

	RetryBaseDelayMs:
		ResolveOperationClass("Relay.RetryBase").RetryMilliseconds,

	RetryMaxDelayMs: ResolveOperationClass("Relay.RetryCap").RetryMilliseconds,
};

export default Limits;
