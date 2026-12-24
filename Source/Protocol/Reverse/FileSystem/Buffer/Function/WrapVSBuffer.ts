/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Buffer/Function/WrapVSBuffer.ts: WrapVSBuffer.
 *
 * @module Protocol/Reverse/FileSystem/Buffer/Function/WrapVSBuffer
 */

import LoadVSBufferClass from "./LoadVSBufferClass.js";

/** Wraps bytes in the ext-host `VSBuffer` class when it is loadable. */

export default (async (Bytes: Uint8Array): Promise<any> => {
	const Ctor = await LoadVSBufferClass();

	if (Ctor && typeof Ctor.wrap === "function") {
		return Ctor.wrap(Bytes);
	}

	return { buffer: Bytes, byteLength: Bytes.byteLength };
});
