/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/CreateSerializableBuffers.ts: builds the `$onMessage` buffer argument.
 *
 * @module Protocol/ReverseDefaults/Function/CreateSerializableBuffers
 */

import LoadBridgeRuntime from "./LoadBridgeRuntime.js";

/**
 * Builds the `$onMessage` buffer argument: `{ value: [] }` for an empty list or
 * a `SerializableObjectWithBuffers` holding real `VSBuffer` entries.
 */
export default async (BytesList: Uint8Array[]): Promise<any | undefined> => {

	if (BytesList.length === 0) return { value: [] };

	const Runtime = await LoadBridgeRuntime();

	if (!Runtime?.VSBuffer || !Runtime?.SerializableObjectWithBuffers) {
		return undefined;
	}

	const VSBuffer = Runtime.VSBuffer!;

	return new Runtime.SerializableObjectWithBuffers!(
		BytesList.map((Bytes) => VSBuffer.wrap(Bytes)),
	);
};
