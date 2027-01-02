/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertSCMRoutes.ts: asserts the scm.* routes select ExtHostSCM handlers.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertSCMRoutes
 */

import { expect } from "vitest";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert the scm.* routes select ExtHostSCM handlers. */
export default (): void => {
	expect(
		ShapeOf(ReverseRequests["scm.provideOriginalResource"], {}),
	).toBe("ExtHostSCM");

	expect(
		RouteProxyOf(ReverseRequests["scm.provideOriginalResource"], {}),
	).toBe("$provideOriginalResource");

	expect(ShapeOf(ReverseRequests["scm.provideHistoryItems"], {})).toBe(
		"ExtHostSCM",
	);

	expect(
		RouteProxyOf(ReverseRequests["scm.provideHistoryItems"], {}),
	).toBe("$provideHistoryItems");

	expect(ShapeOf(ReverseRequests["scm.provideArtifactGroups"], {})).toBe(
		"ExtHostSCM",
	);

	expect(
		RouteProxyOf(ReverseRequests["scm.provideArtifactGroups"], {}),
	).toBe("$provideArtifactGroups");

	expect(ShapeOf(ReverseRequests["scm.provideArtifacts"], {})).toBe(
		"ExtHostSCM",
	);

	expect(RouteProxyOf(ReverseRequests["scm.provideArtifacts"], {})).toBe(
		"$provideArtifacts",
	);

	expect(ShapeOf(ReverseRequests["scm.validateInput"], {})).toBe(
		"ExtHostSCM",
	);

	expect(RouteProxyOf(ReverseRequests["scm.validateInput"], {})).toBe(
		"$validateInput",
	);
};
