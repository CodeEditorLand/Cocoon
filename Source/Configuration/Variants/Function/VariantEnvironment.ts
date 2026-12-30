/**
 * # Cocoon/Source/Configuration/Variants/Function/VariantEnvironment.ts: environment value helper for gates.
 *
 * @module Variants/Function/VariantEnvironment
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
