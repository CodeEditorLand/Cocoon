/**
 * # Cocoon/Source/Configuration/Variants/Function/VariantEnvironment.ts: environment value helper for gates.
 *
 * @module Configuration/Variants/Function/VariantEnvironment
 *
 * ## Contract
 *
 * - `Fn(Env = ReadEnvironment(), Name: string, Fallback: string) -> string`:
 *   the trimmed `Env[Name]`, or `Fallback` when absent or empty; delegates to
 *   `EnvValue`.
 *
 * ## Limits
 *
 * - Trims whitespace only; it does not parse values or read other keys.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import EnvValue from "./EnvValue.js";

/** Environment value helper exported for gates (`LAND_COCOON_*` readers). */
export default (
	Env: NodeJS.ProcessEnv = ReadEnvironment(),

	Name: string,

	Fallback: string,
): string => {
	return EnvValue(Env, Name, Fallback);
};
