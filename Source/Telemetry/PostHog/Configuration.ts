/**
 * # Cocoon/Source/Telemetry/PostHog/Configuration.ts: PostHog configuration read from the environment.
 *
 * @module Telemetry/PostHog/Configuration
 *
 * ## Contract
 *
 * - `ReadConfiguration() -> Configuration` (default export): reads env into `{ Key, Host, Enabled, BatchWindowMilliseconds, BatchMaximum, DistinctIdentifierSeed, Pipe, Emit }`.
 * - `Authorize` -> `Key` (default `""`), `Beam` -> `Host` (default `https://eu.i.posthog.com`), `Pipe` (default `http://127.0.0.1:4318`), `Brand` -> `DistinctIdentifierSeed` (default `""`), `Batch` -> `BatchMaximum` (default `50`), `Buffer` -> `BatchWindowMilliseconds` (default `3000`).
 * - `Enabled` = `Report` AND `Capture` AND `NODE_ENV !== "production"`; `Emit` = `Emit` AND `Capture` AND `NODE_ENV !== "production"`.
 * - Booleans MUST treat only `false`, `0`, `off`, `""` (case-insensitive) as false; numbers MUST be finite and `> 0` or fall back to the default.
 * - `Capture=false` MUST disable both `Enabled` and `Emit`.
 *
 * ## Limits
 *
 * - Does not cache: each call re-reads `process.env`.
 * - Does not validate `Host` or `Pipe` URLs and does not require `Key`; an empty key is returned as-is.
 * - Does not treat `no` as false; it reads as true.
 */

/** PostHog and OTLP settings read from the environment. */
export type Configuration = {
	readonly Key: string;

	readonly Host: string;

	readonly Enabled: boolean;

	readonly BatchWindowMilliseconds: number;

	readonly BatchMaximum: number;

	readonly DistinctIdentifierSeed: string;

	readonly Pipe: string;

	readonly Emit: boolean;
};

const DefaultKey = "";

const DefaultHost = "https://eu.i.posthog.com";

const DefaultBatchWindowMilliseconds = 3000;

const DefaultBatchMaximum = 50;

const ReadString = (Key: string, Fallback: string): string => {
	const Value = process.env[Key];

	return Value && Value.length > 0 ? Value : Fallback;
};

const ReadBoolean = (Key: string, Fallback: boolean): boolean => {
	const Value = process.env[Key];

	if (Value === undefined) return Fallback;

	return !["false", "0", "off", ""].includes(Value.toLowerCase());
};

const ReadNumber = (Key: string, Fallback: number): number => {
	const Value = process.env[Key];

	const Parsed = Value ? Number(Value) : Number.NaN;

	return Number.isFinite(Parsed) && Parsed > 0 ? Parsed : Fallback;
};

// `Capture=false` is the master telemetry kill switch shared with
// Mountain / Sky / Build.sh. Honored regardless of `Report` /
// `Emit` so a single env flip stops both pipes when running an
// airgapped session. Distinct from `.env.Land.Diagnostics`'s `Disable`
// which kills polyfills/shims (not telemetry).
const TelemetryCaptureEnabled = ReadBoolean("Capture", true);

/** Reads the PostHog and OTLP configuration from the current `process.env`. */
export default (): Configuration => ({
	BatchMaximum: ReadNumber("Batch", DefaultBatchMaximum),
	BatchWindowMilliseconds: ReadNumber(
		"Buffer",

		DefaultBatchWindowMilliseconds,
	),
	DistinctIdentifierSeed: process.env["Brand"] ?? "",
	Emit:
		ReadBoolean("Emit", true) &&
		TelemetryCaptureEnabled &&
		process.env["NODE_ENV"] !== "production",
	Enabled:
		ReadBoolean("Report", true) &&
		TelemetryCaptureEnabled &&
		process.env["NODE_ENV"] !== "production",
	Host: ReadString("Beam", DefaultHost),
	Key: ReadString("Authorize", DefaultKey),
	Pipe: ReadString("Pipe", "http://127.0.0.1:4318"),
});
