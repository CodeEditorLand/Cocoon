/**
 * # Cocoon/Source/Configuration/Variants/Function/EnvValue.ts: reads one trimmed environment value.
 *
 * @module Configuration/Variants/Function/EnvValue
 *
 * ## Contract
 *
 * - `Fn(Env: NodeJS.ProcessEnv, Name: string, Fallback: string) -> string`:
 *   the trimmed `Env[Name]`, or `Fallback` when absent or empty.
 *
 * ## Limits
 *
 * - Trims whitespace only; it does not parse booleans, numbers or
 *   empty-string meaning.
 * - Reads the passed environment object directly; it does not default it.
 */

/** Reads one environment value, trimmed, or `Fallback` when absent/empty. */
export default (
	Env: NodeJS.ProcessEnv,

	Name: string,

	Fallback: string,
): string => {
	const Value = Env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
};
