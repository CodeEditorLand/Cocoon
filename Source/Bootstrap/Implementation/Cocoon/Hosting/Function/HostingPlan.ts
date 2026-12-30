/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Function/HostingPlan.ts: resolves the hosting plan.
 *
 * @module Bootstrap/Cocoon/Hosting/Function/HostingPlan
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import RouteFromEnv from "../../../../../Configuration/Route/Function/RouteFromEnv.js";

import HostingFor from "../../../../../Configuration/Variants/Function/HostingFor.js";

import HostingVariants from "../../../../../Configuration/Variants/Value/HostingVariants.js";

import type HostingSelection from "../Interface/HostingSelection.js";

/**
 * Resolves the hosting plan for `Name` (default: the route hosting row).
 *
 * The unified core hosting table (`HostingVariants`) is the single source for
 * the runtime `Mode`, the upstream `Entry` adapter, the accepted `Transports`
 * and the shared `Features`; this function only selects the row and reports
 * an unknown name as `Unsupported`. Reactor and non-Reactor plans and every
 * build flavor resolve through this one function.
 */
export default (
	Name?: string,

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): HostingSelection => {

	const Resolved = Name ?? HostingFor(RouteFromEnv(Env), Env).Name;

	const Row = HostingVariants[Resolved];

	if (!Row) {
		return {
			Entry: "None",

			Features: [],

			Mode: "Unsupported",

			Name: Resolved,

			Reason: `unknown hosting variant: ${Resolved}`,

			Supported: false,

			Transports: [],
		};
	}

	return {
		Entry: Row.Entry,

		Features: Row.Features,

		Mode: Row.Mode,

		Name: Resolved,

		Reason: Row.Reason,

		Supported: Row.Supported,

		Transports: Row.Transports,
	};
};
