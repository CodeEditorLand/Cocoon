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
 *
 * The implementation lives in `Hooks/Telemetry/`; this module is the
 * compatibility barrel and bundle entry re-exporting the functions.
 */

export { default as Active } from "./Telemetry/Function/Active.js";

export { default as Span } from "./Telemetry/Function/Span.js";

export { default as LogEvent } from "./Telemetry/Function/LogEvent.js";

export { default as TraceIdentifier } from "./Telemetry/Function/TraceIdentifier.js";
