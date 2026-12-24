/**
 * # Cocoon/Source/Configuration/Route/Function/RouteFromEnv.ts: reads the route record from the environment.
 *
 * @module Configuration/Route/Function/RouteFromEnv
 */

import type RouteRecord from "../Interface/RouteRecord.js";

import DefaultRoute from "../Value/DefaultRoute.js";

import EnvValue from "./EnvValue.js";

import PresetOfProfile from "./PresetOfProfile.js";

/** Reads the route record from the environment with the Sidecar defaults. */
export default (
	Env: NodeJS.ProcessEnv = process.env,
): RouteRecord => {
	const RouteEnv = Env["LandRoute"]?.trim();

	const ProfileEnv = Env["LandProfile"]?.trim();

	const Route =
		RouteEnv && RouteEnv.length > 0
			? RouteEnv
			: ProfileEnv && ProfileEnv.length > 0
				? (PresetOfProfile(ProfileEnv) ?? ProfileEnv)
				: DefaultRoute;

	return {
		Compile: EnvValue("LandCompile", "Static,ExtensionHost", Env)
			.split(",")
			.map((Each) => Each.trim())
			.filter((Each) => Each.length > 0),

		ExtensionHost: EnvValue("LandExtensionHost", "CocoonNode", Env),

		Route,

		Shell: EnvValue("LandShell", "Tauri", Env),

		Transport: EnvValue("LandTransport", "TauriIPC", Env),

		Workbench: EnvValue("LandWorkbench", "Static", Env),
	};
};
