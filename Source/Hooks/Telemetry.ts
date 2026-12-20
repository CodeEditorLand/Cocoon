/**
 * # Cocoon/Source/Hooks/Telemetry.ts: optional Telemetry hook.
 *
 * @module Hooks/Telemetry
 *
 * ## Contract
 *
 * - `Active() -> boolean`: `HooksEnabled("Telemetry")` and the
 *   `Telemetry/Configuration` `Emit` gate (itself `Emit && Capture &&
 *   NODE_ENV !== "production"`).
 * - `Span(Name, Start, End, Attributes?) -> void`: forwards to
 *   `Telemetry/OTLPBridge` `CaptureSpan` only when `Active()` is true.
 * - `TraceIdentifier() -> string`: forwards to `OTLPBridge` `TraceIdentifier`.
 *
 * ## Limits
 *
 * - Wraps `Telemetry/Configuration` and `Telemetry/OTLPBridge`; those modules
 *   keep the actual HTTP(S) span delivery and production silence.
 */

import Configuration from "../Telemetry/Configuration.js";
import {
	CaptureSpan,
	TraceIdentifier as TraceId,
	type SpanAttributes,
} from "../Telemetry/OTLPBridge.js";
import { HooksEnabled } from "./Enabled.js";

/** Whether optional telemetry capture is active for this process. */
export function Active(): boolean {
	if (!HooksEnabled("Telemetry")) return false;

	return Configuration().Emit;
}

/** Captures one span when optional telemetry is active. */
export function Span(
	Name: string,

	Start: bigint,

	End: bigint,

	Attributes?: SpanAttributes,
): void {
	if (!Active()) return;

	CaptureSpan(Name, Start, End, Attributes);
}

/** Trace identifier forwarded from `OTLPBridge`. */
export function TraceIdentifier(): string {
	return TraceId();
}
