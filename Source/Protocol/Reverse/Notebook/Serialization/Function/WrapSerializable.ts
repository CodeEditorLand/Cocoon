/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Serialization/Function/WrapSerializable.ts: WrapSerializable.
 *
 * @module Protocol/Reverse/Notebook/Serialization/Function/WrapSerializable
 */

import LoadSerializableWrapper from "./LoadSerializableWrapper.js";

/** Wraps `Value` in the ext-host `SerializableObjectWithBuffers` when loadable. */

export default async (Value: any): Promise<any> => {

	const Ctor = await LoadSerializableWrapper();

	if (Ctor) {
		try {
			return new Ctor(Value);
		} catch {
			/* swallow-policy: justified expected constructor fallback to plain envelope */
		}
	}

	return { value: Value };
};
