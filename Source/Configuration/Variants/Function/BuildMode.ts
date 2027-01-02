/**
 * # Cocoon/Source/Configuration/Variants/Function/BuildMode.ts: resolved build mode.
 *
 * @module Configuration/Variants/Function/BuildMode
 *
 * ## Contract
 *
 * - `Fn(Env = ReadEnvironment()) -> BuildModeName`: `LAND_COCOON_BUILD` when
 *   it trims to `Bundle`/`Source`; else `Bundle` for `NODE_ENV=production` or
 *   `Bundle=true`; else `Source` (unminified dev files).
 *
 * ## Limits
 *
 * - Reads only `LAND_COCOON_BUILD`, `NODE_ENV` and `Bundle`; unknown
 *   `LAND_COCOON_BUILD` values fall through to the default rule.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import type BuildModeName from "../Type/BuildModeName.js";

/** Resolved build mode for the build environment. */
export default (Env: NodeJS.ProcessEnv = ReadEnvironment()): BuildModeName => {
	const Explicit = Env["LAND_COCOON_BUILD"]?.trim();

	if (Explicit === "Bundle" || Explicit === "Source") return Explicit;

	if (Env["NODE_ENV"] === "production" || Env["Bundle"] === "true") {
		return "Bundle";
	}

	return "Source";
};
