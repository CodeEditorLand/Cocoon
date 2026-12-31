/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Type/SpanAttributes.ts: span attribute pairs.
 *
 * @module Telemetry/OTLPBridge/Type/SpanAttributes
 */

/** String key-value pairs attached to a captured span. */
type TypeSpanAttributes = ReadonlyArray<readonly [string, string]>;

export type { TypeSpanAttributes as default };
