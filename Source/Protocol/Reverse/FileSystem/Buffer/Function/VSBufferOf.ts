/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/VSBufferOf.ts: VSBufferOf.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/VSBufferOf
 */

import BytesOf from "./BytesOf.js";

import WrapVSBuffer from "./WrapVSBuffer.js";

/** Wraps one buffer-shaped value in a real ext-host `VSBuffer`. */

export default (async (Value: any): Promise<any | undefined> => {
	const Bytes = BytesOf(Value);

	if (!Bytes) return undefined;

	return WrapVSBuffer(Bytes);
});
