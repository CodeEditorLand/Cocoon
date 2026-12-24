/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/ReviveChatTree.ts: ReviveChatTree.
 *
 * @module Protocol/Reverse/Notebook/Function/ReviveChatTree
 */

import VSBufferOf from "../../FileSystem/Buffer/Function/VSBufferOf.js";

/**
 * Recursively revives chat part buffers: a data part's `data` field (and an
 * image-url value's `data` field) becomes a `VSBuffer`.
 */

const Fn = async (Value: any): Promise<any> => {
	if (Value === null || Value === undefined) return Value;

	if (Array.isArray(Value)) {
		const Out: any[] = [];

		for (const Each of Value) {
			Out.push(await Fn(Each));
		}

		return Out;
	}

	if (typeof Value !== "object") return Value;

	if (Value.constructor?.name === "VSBuffer") return Value;

	if (
		Value.buffer instanceof Uint8Array &&
		typeof Value.byteLength === "number" &&
		Object.keys(Value).length <= 2
	) {
		const Buffer = await VSBufferOf(Value);

		return Buffer ?? Value;
	}

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Value)) {
		if (
			Key === "data" &&
			(Value.type === "data" ||
				(Value.mimeType !== undefined && Value.mimeType !== null))
		) {
			const Buffer = await VSBufferOf(Field);

			Out[Key] = Buffer ?? Field;
		} else {
			Out[Key] = await Fn(Field);
		}
	}

	return Out;
};

export default Fn;
