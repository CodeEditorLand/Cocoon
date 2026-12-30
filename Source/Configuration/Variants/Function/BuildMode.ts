/**
 * # Cocoon/Source/Configuration/Variants/Function/BuildMode.ts: resolved build mode.
 *
 * @module Variants/Function/BuildMode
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
