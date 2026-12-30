/**
 * # Cocoon/Source/Hooks/Enabled/Function/HooksEnabled.ts: optional hook selection predicate.
 *
 * @module Hooks/Enabled/Function/HooksEnabled
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import type HookName from "../Type/HookName.js";

/** Whether an optional hook is enabled for the current process. */
export default (
	Name: HookName,

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): boolean => {

	const Raw = Env["LAND_COCOON_HOOKS"]?.trim();

	if (!Raw) return true;

	if (Raw.toLowerCase() === "none") return false;

	return Raw.split(",")
		.map((Each) => Each.trim().toLowerCase())
		.includes(Name.toLowerCase());
};
