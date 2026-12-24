/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/NormalizeNotebookItem.ts: NormalizeNotebookItem.
 *
 * @module Protocol/Reverse/Notebook/Function/NormalizeNotebookItem
 */

import VSBufferOf from "../../FileSystem/Buffer/Function/VSBufferOf.js";

/**
 * Normalizes one notebook output item: `valueBytes`/`value` becomes a
 * `VSBuffer` under `valueBytes` (the ext-host `NotebookCellOutputItem.to`
 * shape), dropping the textual `value` alias.
 */

export default (async (Item: any): Promise<any> => {
	if (!Item || typeof Item !== "object") return Item;

	const Out: Record<string, any> = { ...Item };

	const Source =
		Item.valueBytes ?? Item.ValueBytes ?? Item.value ?? Item.Value;

	if (Source !== undefined) {
		const Buffer = await VSBufferOf(Source);

		if (Buffer) {
			Out.valueBytes = Buffer;

			delete Out.value;

			delete Out.Value;

			delete Out.ValueBytes;
		}
	}

	return Out;
});
