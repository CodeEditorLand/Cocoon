/**
 * # Cocoon/Source/Protocol/MainContext/Type/TelemetryHook.ts: optional telemetry observer hook.
 *
 * @module Protocol/MainContext/Type/TelemetryHook
 */

/** Optional observer for vanilla telemetry calls (`$publicLog`/`$publicLog2`). */
type Type = (Surface: string, Method: string, Arguments: any[]) => void;

export type { Type as default };
