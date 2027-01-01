/**
 * # Cocoon/Source/Protocol/MainContext/Type/TelemetryHook.ts: optional telemetry observer hook.
 *
 * @module Protocol/MainContext/Type/TelemetryHook
 */

/** Optional observer for vanilla telemetry calls (`$publicLog`/`$publicLog2`). */
type TypeTelemetryHook = (
	Surface: string,

	Method: string,

	Arguments: any[],
) => void;

export type { TypeTelemetryHook as default };
