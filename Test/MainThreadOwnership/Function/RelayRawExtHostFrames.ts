/**
 * # Cocoon/Test/MainThreadOwnership/Function/RelayRawExtHostFrames.ts: test body proving stock-owned raw frames relay and Mountain-owned frames are withheld.
 *
 * @module Test/MainThreadOwnership/Function/RelayRawExtHostFrames
 */

import { expect } from "vitest";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../../../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import RegisterExtHostShape from "../../../Source/Protocol/Reply/Function/RegisterExtHostShape.js";

/** Register the shapes and assert the raw ownership filter relays only StockRenderer frames. */
export default (): void => {
	RegisterExtHostShape({
		ExtHostLanguageFeaturesShape: { nid: 8 },

		MainThreadCommandsShape: { nid: 7 },
	});

	const Frame = (
		RequestID: number,

		RPCID: number,

		Method: string,

		Arguments: unknown[] = [],
	): Uint8Array => {
		const MethodBytes = Buffer.from(Method, "utf8");

		const ArgumentBytes = Buffer.from(
			JSON.stringify(Arguments),

			"utf8",
		);

		const Bytes = new Uint8Array(
			5 + 1 + 1 + MethodBytes.length + 4 + ArgumentBytes.length,
		);

		Bytes[0] = 1;

		Bytes.writeUInt32BE(RequestID, 1);

		Bytes[5] = RPCID;

		Bytes[6] = MethodBytes.length;

		Bytes.set(MethodBytes, 7);

		const Offset = 7 + MethodBytes.length;

		Bytes.writeUInt32BE(ArgumentBytes.length, Offset);

		Bytes.set(ArgumentBytes, Offset + 4);

		return Bytes;
	};

	expect(
		ShouldRelayExtHostFrame(Frame(101, 7, "$executeCommand", ["cmd"])),
	).toBe(true);

	expect(
		ShouldRelayExtHostFrame(Frame(102, 8, "$provideHover", [])),
	).toBe(false);

	ResetSuppressedExtHostHandles();
};
