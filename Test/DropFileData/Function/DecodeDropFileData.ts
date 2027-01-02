/**
 * # Cocoon/Test/DropFileData/Function/DecodeDropFileData.ts: test body reviving base64 drop-file JSON replies into a VSBuffer.
 *
 * @module Test/DropFileData/Function/DecodeDropFileData
 */

import { expect } from "vitest";

import DecodeDropFileData from "../../../Source/Protocol/Relay/Function/Transport/DecodeDropFileData.js";

/** Revive `{ buffer }`, bare base64 and byte-array replies through a supplied `VSBuffer` class. */
export default async (): Promise<void> => {
	class FakeVSBuffer {
		buffer: Uint8Array;

		constructor(Value: Uint8Array) {
			this.buffer = new Uint8Array(Value);
		}

		static wrap(Value: Uint8Array): FakeVSBuffer {
			return new FakeVSBuffer(Value);
		}
	}

	const Hello = Buffer.from("hello", "utf8").toString("base64");

	const FromObject = (await DecodeDropFileData(
		{ buffer: Hello },

		FakeVSBuffer,
	)) as FakeVSBuffer;

	expect(FromObject).toBeInstanceOf(FakeVSBuffer);

	expect(Buffer.from(FromObject.buffer).toString("utf8")).toBe("hello");

	const FromString = (await DecodeDropFileData(
		Hello,

		FakeVSBuffer,
	)) as FakeVSBuffer;

	expect(Buffer.from(FromString.buffer).toString("utf8")).toBe("hello");

	const FromArray = (await DecodeDropFileData(
		[104, 105],

		FakeVSBuffer,
	)) as FakeVSBuffer;

	expect(Buffer.from(FromArray.buffer).toString("utf8")).toBe("hi");

	expect(await DecodeDropFileData(null, FakeVSBuffer)).toBeNull();
};
