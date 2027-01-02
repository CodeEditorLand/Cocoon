/**
 * # Cocoon/Source/Configuration/Route/Function/RouteFromEnv.ts: reads the route record from the environment.
 *
 * @module Configuration/Route/Function/RouteFromEnv
 *
 * ## Contract
 *
 * - `Fn(Env?: NodeJS.ProcessEnv) -> RouteRecord`: reads `LandRoute` (else
 *   `LandProfile` mapped through `PresetOfProfile`, else `DefaultRoute` =
 *   `Sidecar`), `LandShell` (default `Tauri`), `LandWorkbench` (default
 *   `Static`), `LandExtensionHost` (default `CocoonNode`), `LandTransport`
 *   (default `TauriIPC`) and `LandCompile` (comma-separated, default
 *   `Static,ExtensionHost`).
 * - When `Env` is omitted (or is `ReadEnvironment()`) and the bundle baked
 *   `__LAND_COCOON_ROUTE__`, returns the precompiled record without reading
 *   the environment.
 *
 * ## Limits
 *
 * - Does not resolve `.env.Land.*` overlays or validate the dimension values;
 *   `Overlays` and consumers own those checks.
 * - `LandCompile` entries are trimmed and empty entries dropped, but no other
 *   value is normalized.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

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
		(Env === undefined || Env === ReadEnvironment()) &&
		typeof __LAND_COCOON_ROUTE__ === "object"
	) {
		return __LAND_COCOON_ROUTE__;
	}

	const Source = Env ?? ReadEnvironment();

	const RouteEnv = EnvValue("LandRoute", "", Source);

	const ProfileEnv = EnvValue("LandProfile", "", Source);

	const Route =
		RouteEnv.length > 0
			? RouteEnv
			: ProfileEnv.length > 0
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
