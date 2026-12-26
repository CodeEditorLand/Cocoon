/**
 * # Cocoon/Source/Protocol/InitData/Function/Lifecycle/ResolveInitDataEnvironment.ts: resolves the environment fields and advances the lifecycle to Delivered.
 *
 * @module Protocol/InitData/Function/Lifecycle/ResolveInitDataEnvironment
 */

import type InitDataLifecycle from "../../Interface/InitDataLifecycle.js";

import ResolveLanguage from "../Language/ResolveLanguage.js";

import ResolveURISchemeValue from "../URI/ResolveURISchemeValue.js";

/** Resolves the environment fields and advances the lifecycle to `Delivered`. */
export default (
	Data: any,

	Product: any,

	Lifecycle: InitDataLifecycle,
): any => {

	if (!Data || typeof Data !== "object") {
		Lifecycle.Advance();

		Lifecycle.Advance();

		Lifecycle.Advance();

		return Data;
	}

	if (!Data.environment || typeof Data.environment !== "object") {
		Lifecycle.Advance();

		Lifecycle.Advance();

		Lifecycle.Advance();

		return Data;
	}

	const Environment = { ...Data.environment };

	Environment.appLanguage = ResolveLanguage(Environment.appLanguage);

	Lifecycle.Advance();

	Environment.appUriScheme = ResolveURISchemeValue(
		Environment.appUriScheme,

		Product,
	);

	Lifecycle.Advance();

	Data.environment = Environment;

	Lifecycle.Advance();

	return Data;
};
