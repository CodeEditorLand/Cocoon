/**
 * # Cocoon/Source/Configuration/Variants/Function/EnvValue.ts: reads one trimmed environment value.
 *
 * @module Variants/Function/EnvValue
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
