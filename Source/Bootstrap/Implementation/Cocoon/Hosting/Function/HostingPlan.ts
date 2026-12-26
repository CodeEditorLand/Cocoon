/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Function/HostingPlan.ts: resolves the hosting plan.
 *
 * @module Bootstrap/Cocoon/Hosting/Function/HostingPlan
 */

import RouteFromEnv from "../../../../../Configuration/Route/Function/RouteFromEnv.js";

import HostingFor from "../../../../../Configuration/Variants/Function/HostingFor.js";

import HostingVariants from "../../../../../Configuration/Variants/Value/HostingVariants.js";

import type HostingSelection from "../Interface/HostingSelection.js";

/** Resolves the hosting plan for `Name` (default: the route hosting row). */
export default (
	Name?: string,

	Env: NodeJS.ProcessEnv = process.env,
): HostingSelection => {

	const Resolved = Name ?? HostingFor(RouteFromEnv(Env), Env).Name;

	const Reason =
		HostingVariants[Resolved]?.Reason ??
		`unknown hosting variant: ${Resolved}`;

	if (Resolved === "CocoonInProcess") {
		return { Mode: "InProcess", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "CocoonChild") {
		return { Mode: "Child", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "WebWorker") {
		return { Mode: "Worker", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "ServerChild") {
		return { Mode: "External", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "None") {
		return { Mode: "None", Name: Resolved, Reason, Supported: true };
	}

	return { Mode: "Unsupported", Name: Resolved, Reason, Supported: false };
};
