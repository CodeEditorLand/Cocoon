/**
 * # Cocoon/Source/Configuration/Route/Function/RouteFromEnv.ts: reads the route record from the environment.
 *
 * @module Configuration/Route/Function/RouteFromEnv
 */

import type RouteRecord from "../Interface/RouteRecord.js";

import DefaultRoute from "../Value/DefaultRoute.js";

import EnvValue from "./EnvValue.js";

import PresetOfProfile from "./PresetOfProfile.js";

declare const __LAND_COCOON_ROUTE__: RouteRecord | undefined;

/** Reads the route record from the environment with the Sidecar defaults. */
export default (Env?: NodeJS.ProcessEnv): RouteRecord => {
	// The bundle plan bakes the resolved record into the build defines. Use it
	// whenever the caller did not pass a different environment, so bundled
	// callers neither read six env keys nor allocate a record per call.
	if (
		(Env === undefined || Env === process.env) &&
		typeof __LAND_COCOON_ROUTE__ === "object"
	) {
		return __LAND_COCOON_ROUTE__;
	}

	const Source = Env ?? process.env;

	const RouteEnv = Source["LandRoute"]?.trim();

	const ProfileEnv = Source["LandProfile"]?.trim();

	const Route =
		RouteEnv && RouteEnv.length > 0
			? RouteEnv
			: ProfileEnv && ProfileEnv.length > 0
				? (PresetOfProfile(ProfileEnv) ?? ProfileEnv)
				: DefaultRoute;

	return {
		Compile: EnvValue("LandCompile", "Static,ExtensionHost", Source)
			.split(",")
			.map((Each) => Each.trim())
			.filter((Each) => Each.length > 0),

		ExtensionHost: EnvValue("LandExtensionHost", "CocoonNode", Source),

		Route,

		Shell: EnvValue("LandShell", "Tauri", Source),

		Transport: EnvValue("LandTransport", "TauriIPC", Source),

		Workbench: EnvValue("LandWorkbench", "Static", Source),
	};
};
