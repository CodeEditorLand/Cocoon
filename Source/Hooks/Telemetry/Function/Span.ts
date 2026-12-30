/**
 * # Cocoon/Source/Hooks/Telemetry/Function/Span.ts: captures one span when optional telemetry is active.
 *
 * @module Hooks/Telemetry/Function/Span
 */

import CaptureSpan from "../../../Telemetry/OTLPBridge/Function/CaptureSpan.js";

import type SpanAttributes from "../../../Telemetry/OTLPBridge/Type/SpanAttributes.js";

import Active from "./Active.js";

/** Captures one span when optional telemetry is active. */
export default (
	Name: string,

	Start: bigint,

	End: bigint,

	Attributes?: SpanAttributes,
): void => {

	if (!Active()) return;

	CaptureSpan(Name, Start, End, Attributes);
};
