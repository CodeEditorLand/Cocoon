/**
 * # Cocoon/Source/Telemetry/OTLPBridge.ts: fire-and-forget OTLP span exporter.
 *
 * @module Telemetry/OTLPBridge
 *
 * ## Contract
 *
 * - `CaptureSpan(Name, StartNano, EndNano, Attributes?) -> void`: queues one span and POSTs a `resourceSpans` payload (built by the shared Common `OTLP` helper) to `<Pipe>/v1/traces` via `node:http` or `node:https`; timestamps are Unix-epoch nanoseconds (`NowNano()` = `SystemClock.WallMillis() * 1_000_000`) and a `Pipe` path prefix (for example `http://host/otlp`) is preserved. When the exporter is idle the span is sent immediately; spans queued while a request is in flight or waiting for a retry are coalesced into one payload with multiple spans (bounded queue of 256, oldest dropped first). A `land:*` name must resolve to a generated `Common::Telemetry::Schema` event/mark row; an unknown `land:*` name is refused before queueing. Non-`land:` names (`maincontext.*` and other MainContext RPC diagnostics) are the external telemetry boundary and stay pass-through.
 * - `WithSpan(Name, Body, Attributes?) -> Promise<Result>`: times `Body`, emits `<Name>` on success and `<Name>:error` (not doubled when `Name` already ends with `:error`) with an `error` attribute on throw, then rethrows.
 * - `TraceIdentifier() -> string`: lazily generates and caches one 32-hex-character trace ID per process via the shared Common `NewTraceIdentifier` helper.
 * - `MUST NOT` emit when `NODE_ENV === "production"` or the `Emit` configuration flag is false (mechanism: early return folded by esbuild `define`).
 * - Transient failures (request error, timeout, synchronous throw, HTTP 408/429/5xx or undefined status) requeue the batch and retry with exponential backoff (100 ms doubling, capped at 2 s) for at most 4 total attempts per batch; after the budget is spent the batch is dropped but export stays available for newer spans. A non-retryable 4xx status (other than 408/429) disables export for the rest of the process (`OTLPAvailable = false`) and drops queued spans.
 * - Status code MUST be `2` when `Name` contains `error`, else `1`.
 *
 * ## Limits
 *
 * - Does not flush pending spans on exit; request timeout is 200 ms and failures are swallowed. Retry timers are marked unreferenced through `Timer.Unreference()` so they never keep the process alive.
 * - Does not re-enable export once a non-retryable 4xx disabled it, and does not validate span IDs or timestamps.
 * - Does not guarantee delivery: the HTTP request is started and not awaited; a batch that exhausts its retry budget is dropped.
 * - `OTLPAvailable` starts from `Configuration.Emit`; there is no OTLP-specific enable flag.
 *
 * The implementation lives in `Telemetry/OTLPBridge/`; this module is the
 * compatibility barrel re-exporting the helpers, type and default bridge.
 */

export type { default as SpanAttributes } from "./OTLPBridge/Type/SpanAttributes.js";

export { default as TraceIdentifier } from "./OTLPBridge/Function/TraceIdentifier.js";

export { default as CaptureSpan } from "./OTLPBridge/Function/CaptureSpan.js";

export { default as WithSpan } from "./OTLPBridge/Function/WithSpan.js";

export { default } from "./OTLPBridge/Value/Bridge.js";
