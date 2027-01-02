/**
 * # Cocoon/Source/Configuration/Route/Function/EnvValue.ts: reads one environment value.
 *
 * @module Configuration/Route/Function/EnvValue
 *
 * ## Contract
 *
 * - `Fn(Name: string, Fallback: string, Env = ReadEnvironment()) -> string`:
 *   the trimmed `Env[Name]`, or `Fallback` when the key is absent or empty.
 * - `Env` defaults to `ReadEnvironment()`; an explicit environment is read as
 *   given.
 *
 * ## Limits
 *
 * - Trims whitespace only; it does not parse booleans, numbers or
 *   empty-string meaning.
 * - Reads through the Common generated environment registry, not raw
 *   `process.env`.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

/** Reads one environment value, trimmed, or `Fallback` when absent/empty. */
export default (
	Name: string,

	Fallback: string,

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): string => {
	const Value = Env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
};
