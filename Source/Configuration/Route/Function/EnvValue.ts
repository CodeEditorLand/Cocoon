/**
 * # Cocoon/Source/Configuration/Route/Function/EnvValue.ts: reads one environment value.
 *
 * @module Configuration/Route/Function/EnvValue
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
