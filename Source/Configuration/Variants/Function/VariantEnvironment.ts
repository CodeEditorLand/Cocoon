/**
 * # Cocoon/Source/Configuration/Variants/Function/VariantEnvironment.ts: environment value helper for gates.
 *
 * @module Variants/Function/VariantEnvironment
 */

import EnvValue from "./EnvValue.js";

/** Environment value helper exported for gates (`LAND_COCOON_*` readers). */
export default (
	Env: NodeJS.ProcessEnv = process.env,

	Name: string,

	Fallback: string,
): string => {

	return EnvValue(Env, Name, Fallback);
};
