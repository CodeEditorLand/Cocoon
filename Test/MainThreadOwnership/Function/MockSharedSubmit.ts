/**
 * # Cocoon/Test/MainThreadOwnership/Function/MockSharedSubmit.ts: mocks the Relay transport `Shared` flow with a spying `Submit`.
 *
 * @module Test/MainThreadOwnership/Function/MockSharedSubmit
 */

import { vi } from "vitest";

/** Mock the Relay Shared flow module and return the Submit spy. */
export default () => {
	const Submit = vi.fn(async () => ({ ok: true }));

	vi.doMock("../../../Source/Protocol/Relay/Function/Flow/Shared.js", () => ({
		default: () => ({ Submit }),
	}));

	return Submit;
};
