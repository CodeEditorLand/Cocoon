/**
 * # Cocoon/Test/MainThreadOwnership/Function/ClassifyDiagnosticsAndDecorations.ts: test body classifying diagnostics and decoration methods as StockRenderer.
 *
 * @module Test/MainThreadOwnership/Function/ClassifyDiagnosticsAndDecorations
 */

import { expect } from "vitest";

import {
	LookupMainThreadOwnership,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

/** Assert diagnostics and decoration methods stay StockRenderer on surface and raw lookups. */
export default (): void => {
	for (const Name of ["changeMany", "clear"]) {
		const Decision = LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadDiagnosticsShape",

			`$${Name}`,
		);

		expect(Decision.Owner).toBe("StockRenderer");

		expect(ShouldRelayToRenderer(Decision)).toBe(true);

		expect(ShouldForwardToMountain(Decision)).toBe(false);

		expect(LookupMainThreadOwnership(undefined, `$${Name}`).Owner).toBe(
			"StockRenderer",
		);
	}

	for (const Name of [
		"registerDecorationProvider",

		"unregisterDecorationProvider",

		"onDidChange",
	]) {
		const Decision = LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadDecorationsShape",

			`$${Name}`,
		);

		expect(Decision.Owner).toBe("StockRenderer");

		expect(ShouldRelayToRenderer(Decision)).toBe(true);

		expect(ShouldForwardToMountain(Decision)).toBe(false);

		expect(LookupMainThreadOwnership(undefined, `$${Name}`).Owner).toBe(
			"StockRenderer",
		);
	}
};
