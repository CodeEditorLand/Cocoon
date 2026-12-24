/**
 * # Cocoon/Source/Telemetry/OTLPBridge.ts: fire-and-forget OTLP span exporter.
 *
 * @module Telemetry/OTLPBridge
 *
 * ## Contract
 *
 * - `CaptureSpan(Name, StartNano, EndNano, Attributes?) -> void`: POSTs one `resourceSpans` payload to `<Pipe>/v1/traces` via `node:http` or `node:https`; timestamps are Unix-epoch nanoseconds (`Date.now() * 1_000_000`) and a `Pipe` path prefix (for example `http://host/otlp`) is preserved.
 * - `WithSpan(Name, Body, Attributes?) -> Promise<Result>`: times `Body`, emits `<Name>` on success and `<Name>:error` with an `error` attribute on throw, then rethrows.
 * - `TraceIdentifier() -> string`: lazily generates and caches one 32-hex-character trace ID per process.
 * - `MUST NOT` emit when `NODE_ENV === "production"` or the `Emit` configuration flag is false (mechanism: early return folded by esbuild `define`).
 * - Disables export for the rest of the process on a non-2xx/undefined status, a request error, or a synchronous throw (mechanism: `OTLPAvailable = false`); `MUST NOT` retry.
 * - Status code MUST be `2` when `Name` contains `error`, else `1`.
 *
 * ## Limits
 *
 * - Does not batch, queue, retry, or flush pending spans on exit; request timeout is 200 ms and failures are swallowed.
 * - Does not re-enable export once disabled, and does not validate span IDs or timestamps.
 * - Does not guarantee delivery: the HTTP request is started and not awaited.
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
