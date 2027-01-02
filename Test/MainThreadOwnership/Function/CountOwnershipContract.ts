/**
 * # Cocoon/Test/MainThreadOwnership/Function/CountOwnershipContract.ts: test body counting the generated ownership contract and classifying the 35 language registrations.
 *
 * @module Test/MainThreadOwnership/Function/CountOwnershipContract
 */

import { expect } from "vitest";

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
} from "../../../Source/Protocol/Generated/MainThreadProtocol.js";

import {
	LookupMainThreadOwnership,
	MainThreadOwnershipCounts,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

/** Count the explicit generated contract and assert every language registration is StockRenderer. */
export default (): void => {
	const LanguageRows = Object.values(MainThreadMethodRows).filter(
		(Row) =>
			Row.Shape === "MainThreadLanguageFeaturesShape" && Row.Register,
	);

	expect(LanguageRows).toHaveLength(35);

	for (const Row of LanguageRows) {
		expect(Row.Owner).toBe("StockRenderer");

		expect(Row.RawRelay).toBe(true);

		expect(Row.MountainForward).toBe(false);

		const Decision = LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			Row.Method,
		);

		expect(Decision.Classification).toBe("Row");

		expect(Decision.Owner).toBe("StockRenderer");

		expect(Decision.RawRelay).toBe(true);

		expect(Decision.MountainForward).toBe(false);

		expect(ShouldRelayToRenderer(Decision)).toBe(true);

		expect(ShouldForwardToMountain(Decision)).toBe(false);
	}

	for (const Method of [
		...LanguageRows.map((Row) => Row.Method),

		"$unregister",
	]) {
		const RawDecision = LookupMainThreadOwnership(undefined, Method);

		expect(RawDecision.Owner, Method).toBe("StockRenderer");

		expect(ShouldRelayToRenderer(RawDecision)).toBe(true);

		expect(ShouldForwardToMountain(RawDecision)).toBe(false);
	}

	expect(MainThreadOwnershipCounts.MethodCount).toBe(
		Object.keys(MainThreadMethodRows).length,
	);

	expect(MainThreadOwnershipCounts.Rows.StockRenderer).toBe(
		MainThreadOwnershipCounts.MethodCount,
	);

	expect(MainThreadOwnershipCounts.RawMethodCount).toBe(
		Object.keys(MainThreadRawMethodContracts).length,
	);

	const Unknown = LookupMainThreadOwnership(
		"ExtHostRPC/MainThreadCommandsShape",

		"$notARealGeneratedMethod",
	);

	expect(Unknown.Classification).toBe("Unclassified");

	expect(Unknown.Owner).toBe("Unclassified");

	expect(Unknown.RawRelay).toBe(true);

	expect(Unknown.MountainForward).toBe(false);
};
