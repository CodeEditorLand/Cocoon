/**
 * # Cocoon/Test/MainThreadOwnership/Function/KeepRelayAndMountainForwardExclusive.ts: test body proving raw relay and Mountain forwarding stay mutually exclusive for every row and raw contract.
 *
 * @module Test/MainThreadOwnership/Function/KeepRelayAndMountainForwardExclusive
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

/** Assert no generated row or raw contract is relayed and forwarded at the same time. */
export default (): void => {
	for (const Row of Object.values(MainThreadMethodRows)) {
		expect(Row.RawRelay && Row.MountainForward).toBe(false);

		const Decision = LookupMainThreadOwnership(
			`ExtHostRPC/${Row.Shape}`,

			Row.Method,
		);

		expect(Decision.RawRelay && Decision.MountainForward).toBe(false);

		expect(ShouldRelayToRenderer(Decision)).toBe(Decision.RawRelay);

		expect(ShouldForwardToMountain(Decision)).toBe(
			Decision.MountainForward,
		);
	}

	for (const Contract of Object.values(MainThreadRawMethodContracts)) {
		expect(Contract.RawRelay && Contract.MountainForward).toBe(false);
	}

	for (const Method of Object.keys(MainThreadRawMethodContracts)) {
		const Contract = LookupMainThreadOwnership(undefined, `$${Method}`);

		expect(Contract.RawRelay && Contract.MountainForward).toBe(false);
	}

	expect(MainThreadOwnershipCounts.RawRelayAndMountainForwardRows).toBe(
		0,
	);

	expect(
		MainThreadOwnershipCounts.RawRelayAndMountainForwardRawMethods,
	).toBe(0);
};
