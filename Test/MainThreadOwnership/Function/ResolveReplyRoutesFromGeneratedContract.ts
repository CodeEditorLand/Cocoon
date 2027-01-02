/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResolveReplyRoutesFromGeneratedContract.ts: test body proving reply routes and dispositions resolve only from the explicit generated contract.
 *
 * @module Test/MainThreadOwnership/Function/ResolveReplyRoutesFromGeneratedContract
 */

import { expect } from "vitest";

import { MainThreadMethodRows } from "../../../Source/Protocol/Generated/MainThreadProtocol.js";

import { LookupMainThreadOwnership } from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

import ResolveReplyDisposition from "../../../Source/Protocol/Reply/Function/ResolveReplyDisposition.js";

import ResolveReplyRoute from "../../../Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.js";

import SetRendererRelayAvailable from "../../../Source/Protocol/Reply/Function/SetRendererRelayAvailable.js";

/** Assert reply routes mirror generated ownership and dispositions honor the renderer sink. */
export default (): void => {
	const Route = ResolveReplyRoute(
		"ExtHostRPC/MainThreadCommandsShape",

		"$executeCommand",
	);

	expect(Route.Body.Owner).toBe("StockRenderer");

	expect(Route.Body.RawRelay).toBe(true);

	expect(Route.Body.MountainForward).toBe(false);

	expect(Route.Body.StockReply).toBe("AwaitRenderer");

	expect(Route.Body.Deferred).toBe(true);

	const MountainRoute = ResolveReplyRoute(
		"ExtHostRPC/ExtHostLanguageFeaturesShape",

		"$provideHover",
	);

	expect(MountainRoute.Body.Owner).toBe("Mountain");

	expect(MountainRoute.Body.MountainForward).toBe(true);

	expect(MountainRoute.Body.RawRelay).toBe(false);

	const Unknown = ResolveReplyRoute(
		"ExtHostRPC/MainThreadCommandsShape",

		"$notARealGeneratedMethod",
	);

	expect(Unknown.Body.Owner).toBe("Unclassified");

	expect(Unknown.Body.RawRelay).toBe(true);

	expect(Unknown.Body.MountainForward).toBe(false);

	for (const Row of Object.values(MainThreadMethodRows)) {
		const Resolution = ResolveReplyRoute(
			`ExtHostRPC/${Row.Shape}`,

			Row.Method,
		);

		const Decision = LookupMainThreadOwnership(
			`ExtHostRPC/${Row.Shape}`,

			Row.Method,
		);

		expect(Resolution.Body.Owner).toBe(Decision.Owner);

		expect(Resolution.Body.RawRelay).toBe(Decision.RawRelay);

		expect(Resolution.Body.MountainForward).toBe(
			Decision.MountainForward,
		);

		expect(Resolution.Body.StockReply).toBe(Decision.StockReply);
	}

	SetRendererRelayAvailable(false);

	expect(
		ResolveReplyDisposition(
			ResolveReplyRoute(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",
			),
		),
	).toBe("Answer");

	expect(
		ResolveReplyDisposition(
			ResolveReplyRoute(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",
			),
		),
	).toBe("RefuseNoRenderer");

	expect(
		ResolveReplyDisposition(
			ResolveReplyRoute(
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideHover",
			),
		),
	).toBe("ForwardMountain");

	SetRendererRelayAvailable(true);

	expect(
		ResolveReplyDisposition(
			ResolveReplyRoute(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",
			),
		),
	).toBe("Answer");
};
