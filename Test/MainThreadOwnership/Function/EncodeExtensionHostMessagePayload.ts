/**
 * # Cocoon/Test/MainThreadOwnership/Function/EncodeExtensionHostMessagePayload.ts: test body proving the ext-host message payload encoder is byte-identical to JSON.stringify.
 *
 * @module Test/MainThreadOwnership/Function/EncodeExtensionHostMessagePayload
 */

import { expect } from "vitest";

import { EncodeExtHostMessagePayload } from "../../../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

/** Assert the payload encoder writes the exact `{ data: number[] }` JSON bytes. */
export default (): void => {
	for (const Bytes of [
		new Uint8Array([]),

		new Uint8Array([0, 9, 10, 99, 100, 199, 255]),

		Uint8Array.from({ length: 256 }, (_, Index) => Index),
	]) {
		expect(EncodeExtHostMessagePayload(Bytes).toString("utf8")).toBe(
			JSON.stringify({ data: Array.from(Bytes) }),
		);
	}
};
