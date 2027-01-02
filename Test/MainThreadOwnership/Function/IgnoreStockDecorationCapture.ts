/**
 * # Cocoon/Test/MainThreadOwnership/Function/IgnoreStockDecorationCapture.ts: test body proving stock-owned decoration handles are not captured for the Sky aggregate provider.
 *
 * @module Test/MainThreadOwnership/Function/IgnoreStockDecorationCapture
 */

import { expect, vi } from "vitest";

import MockSharedSubmit from "./MockSharedSubmit.js";

/** Assert a stock-owned decoration registration leaves the Relay capture empty and Submit uncalled. */
export default async (): Promise<void> => {
	const Submit = MockSharedSubmit();

	vi.resetModules();

	const { default: DecorationProviderEntries } = await import(
		"../../../Source/Protocol/Relay/Function/Capture/DecorationProviderEntries.js"
	);

	const { default: ResetRelayState } = await import(
		"../../../Source/Protocol/Relay/Function/Queue/ResetRelayState.js"
	);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	ResetRelayState();

	await expect(
		CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadDecorationsShape",

			"$registerDecorationProvider",

			[77, "acme.decorations"],
		),
	).resolves.toBeUndefined();

	expect(DecorationProviderEntries()).toEqual([]);

	expect(Submit).not.toHaveBeenCalled();
};
