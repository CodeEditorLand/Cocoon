/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResolveRequestResultWires.ts: test body proving request/result wires carry the explicit stock contract without Mountain forwarding.
 *
 * @module Test/MainThreadOwnership/Function/ResolveRequestResultWires
 */

import { expect } from "vitest";

import {
	LookupMainThreadOwnership,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

/** Assert stock request/result wires await the renderer and ambiguous raw methods are explicit Unclassified. */
export default (): void => {
	const Cases: Array<[string, string]> = [
		["ExtHostRPC/MainThreadCommandsShape", "$executeCommand"],

		["ExtHostRPC/MainThreadTextEditorsShape", "$tryApplyEdits"],

		["ExtHostRPC/MainThreadOutputServiceShape", "$register"],

		["ExtHostRPC/MainThreadOutputServiceShape", "$update"],

		[
			"ExtHostRPC/MainThreadLanguageFeaturesShape",
			"$resolvePasteFileData",
		],
	];

	for (const [Surface, Method] of Cases) {
		const Decision = LookupMainThreadOwnership(Surface, Method);

		expect(Decision.Owner, `${Surface} ${Method}`).toBe(
			"StockRenderer",
		);

		expect(Decision.Classification).toBe("Row");

		expect(Decision.RawRelay).toBe(true);

		expect(Decision.MountainForward).toBe(false);

		expect(Decision.StockReply).toBe("AwaitRenderer");

		expect(Decision.MountainReply).toBe("None");

		expect(Decision.RequiresReplyRouting).toBe(true);

		expect(ShouldRelayToRenderer(Decision)).toBe(true);

		expect(ShouldForwardToMountain(Decision)).toBe(false);
	}

	// Inferred stock-owned synchronous void method.
	expect(
		LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$setEntry",
		).Owner,
	).toBe("StockRenderer");

	expect(
		LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$setEntry",
		).RequiresReplyRouting,
	).toBe(false);

	expect(
		ShouldForwardToMountain(
			LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",
			),
		),
	).toBe(false);

	// Unclassified MainThread methods are explicit, never an implicit Split.
	expect(
		LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$notARealMethod",
		).Owner,
	).toBe("Unclassified");

	// Ambiguous raw method names are explicit Unclassified stock-only raw relay,
	// never an implicit Split.
	const AmbiguousRaw = LookupMainThreadOwnership(undefined, "$executeCommand");

	expect(AmbiguousRaw.Owner).toBe("Unclassified");

	expect(AmbiguousRaw.Classification).toBe("Unclassified");

	expect(AmbiguousRaw.RawRelay).toBe(true);

	expect(AmbiguousRaw.MountainForward).toBe(false);

	expect(ShouldRelayToRenderer(AmbiguousRaw)).toBe(true);

	expect(ShouldForwardToMountain(AmbiguousRaw)).toBe(false);

	// An unambiguous raw request/result method keeps its RawMethodContract.
	const RawEdits = LookupMainThreadOwnership(undefined, "$tryApplyEdits");

	expect(RawEdits.Owner).toBe("StockRenderer");

	expect(RawEdits.Classification).toBe("RawMethodContract");

	expect(RawEdits.StockReply).toBe("AwaitRenderer");

	expect(RawEdits.RequiresReplyRouting).toBe(true);

	expect(ShouldRelayToRenderer(RawEdits)).toBe(true);

	expect(ShouldForwardToMountain(RawEdits)).toBe(false);
};
