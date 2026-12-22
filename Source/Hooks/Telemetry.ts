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
 *   `Telemetry/OTLPBridge` `CaptureSpan` only when `Active()` is true; `Start`
 *   and `End` are Unix-epoch nanoseconds.
 * - `LogEvent(Surface, Method, Arguments) -> void`: maps vanilla
 *   `MainThreadTelemetryShape` `$publicLog`/`$publicLog2` calls to a
 *   `maincontext.<Method>` span (`event`/`surface`/`method`/`args` attributes)
 *   when `Active()` is true; silent otherwise.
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
	TraceIdentifier as TraceID,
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

/** Captures one MainContext telemetry event as a span when active. */
export function LogEvent(
	Surface: string,

	Method: string,

	Arguments: any[],
): void {

	if (!Active()) return;

	const Now = BigInt(Date.now()) * 1_000_000n;

	const EventName = typeof Arguments[0] === "string" ? Arguments[0] : Method;

	Span(`maincontext.${Method}`, Now, Now, [
		["event", EventName],

		["surface", Surface],

		["method", Method],

		["args", String(Arguments.length)],
	]);
}

/** Trace identifier forwarded from `OTLPBridge`. */
export function TraceIdentifier(): string {

	return TraceID();
}
