/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Value/Bridge.ts: default OTLP helper object.
 *
 * @module Telemetry/OTLPBridge/Value/Bridge
 */

import CaptureSpan from "../Function/CaptureSpan.js";

import TraceIdentifier from "../Function/TraceIdentifier.js";

import WithSpan from "../Function/WithSpan.js";

/** Default bridge object exposing the span helpers. */
export default { CaptureSpan, TraceIdentifier, WithSpan };
