/**
 * # Cocoon/Source/Telemetry/Configuration.ts: OTLP telemetry configuration read from the environment.
 *
 * @module Telemetry/Configuration
 *
 * ## Contract
 *
 * - `ReadConfiguration() -> Configuration` (default export): reads env into
 *   `{ Pipe, Emit }`.
 * - `Pipe` defaults to `http://127.0.0.1:4318`; `Emit` = `Emit` AND `Capture`
 *   AND `NODE_ENV !== "production"`.
 * - Booleans MUST treat only `false`, `0`, `off`, `""` (case-insensitive) as
 *   false.
 * - `Capture=false` MUST disable `Emit`.
 *
 * ## Limits
 *
 * - Does not cache: each call re-reads `process.env`.
 * - Does not validate `Pipe` URLs.
 * - Does not treat `no` as false; it reads as true.
 */

/** OTLP settings read from the environment. */
export type Configuration = {

	readonly Pipe: string;

	readonly Emit: boolean;
};

const ReadString = (Key: string, Fallback: string): string => {

	const Value = process.env[Key];

	return Value && Value.length > 0 ? Value : Fallback;
};

const ReadBoolean = (Key: string, Fallback: boolean): boolean => {

	const Value = process.env[Key];

	if (Value === undefined) return Fallback;

	return !["false", "0", "off", ""].includes(Value.trim().toLowerCase());
};

/** Reads the OTLP configuration from the current `process.env`. */
export default (): Configuration => ({
	// `Capture=false` is the master telemetry kill switch shared with
	// Mountain / Sky / Build.sh; read per call so env changes are observed.
	Emit:
		ReadBoolean("Emit", true) &&
		ReadBoolean("Capture", true) &&
		process.env["NODE_ENV"] !== "production",
	Pipe: ReadString("Pipe", "http://127.0.0.1:4318"),
});
