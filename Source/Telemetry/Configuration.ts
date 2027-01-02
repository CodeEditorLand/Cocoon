/**
 * # Cocoon/Source/Telemetry/Configuration.ts: OTLP telemetry configuration read from the environment.
 *
 * @module Telemetry/Configuration
 *
 * ## Contract
 *
 * - `ReadConfiguration() -> Configuration` (default export): reads process env
 *   into `{ Pipe, Emit }` through the shared Common `ResolveTelemetryConfiguration`
 *   with `ProductionAwarePolicy`.
 * - `Pipe` defaults to Common `DefaultPipe`; `Emit` = `Emit` AND `Capture` AND
 *   `NODE_ENV !== "production"`.
 * - Booleans MUST treat only `false`, `0`, `off`, `""` (case-insensitive) as
 *   false.
 * - `Capture=false` MUST disable `Emit`.
 *
 * ## Limits
 *
 * - Does not cache: each call re-reads the process environment.
 * - Does not validate `Pipe` URLs.
 * - Does not treat `no` as false; it reads as true.
 *
 * The implementation lives in `Telemetry/Configuration/`; this module is the
 * compatibility barrel re-exporting the type and default function.
 */

export type { default as Configuration } from "./Configuration/Type/Configuration.js";

export { default } from "./Configuration/Function/ReadConfiguration.js";
