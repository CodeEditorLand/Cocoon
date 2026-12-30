/**
 * # Cocoon/Source/Protocol/Socket/Function/TransportPlan.ts: resolves the runtime transport plan.
 *
 * @module Protocol/Socket/Function/TransportPlan
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import RouteFromEnv from "../../../Configuration/Route/Function/RouteFromEnv.js";

import TransportFor from "../../../Configuration/Variants/Function/TransportFor.js";

import TransportVariants from "../../../Configuration/Variants/Value/TransportVariants.js";

import type TransportSelection from "../Interface/TransportSelection.js";

/** Resolves the transport plan for `Name` (default: the route transport). */
export default (
	Name?: string,

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): TransportSelection => {
	const Resolved = Name ?? TransportFor(RouteFromEnv(Env), Env).Name;

	const Reason =
		TransportVariants[Resolved]?.Reason ?? `unknown transport: ${Resolved}`;

	if (Resolved === "Pipe" || Resolved === "Bridge") {
		return { Mode: "Listen", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "InheritedSocket") {
		return {
			Mode: "InheritedFd",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	if (Resolved === "MessagePort") {
		return {
			Mode: "MessagePort",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	if (Resolved === "Stdio") {
		return {
			Mode: "Stdio",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	return {
		Mode: "Unsupported",

		Name: Resolved,

		Reason,

		Supported: false,
	};
};
