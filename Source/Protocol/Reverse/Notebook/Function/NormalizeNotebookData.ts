/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/NormalizeNotebookData.ts: NormalizeNotebookData.
 *
 * @module Protocol/Reverse/Notebook/Function/NormalizeNotebookData
 */

import NormalizeNotebookItem from "./NormalizeNotebookItem.js";

/** Normalizes a `NotebookData` payload's cells/output items in place-safe copies. */

export default (async (Data: any): Promise<any> => {
	if (!Data || typeof Data !== "object") return Data;

	const Raw =
		Data.value &&
		typeof Data.value === "object" &&
		!Array.isArray(Data.cells)
			? Data.value
			: Data;

	if (!Raw || typeof Raw !== "object") return Raw;

	const Out: Record<string, any> = { ...Raw };

	if (Array.isArray(Raw.cells)) {
		Out.cells = [];

		for (const Cell of Raw.cells) {
			if (!Cell || typeof Cell !== "object") {
				Out.cells.push(Cell);

				continue;
			}

			const CellOut: Record<string, any> = { ...Cell };

			if (Array.isArray(Cell.outputs)) {
				CellOut.outputs = [];

				for (const Output of Cell.outputs) {
					if (!Output || typeof Output !== "object") {
						CellOut.outputs.push(Output);

						continue;
					}

					const OutputOut: Record<string, any> = { ...Output };

					if (Array.isArray(Output.items)) {
						OutputOut.items = [];

						for (const Item of Output.items) {
							OutputOut.items.push(
								await NormalizeNotebookItem(Item),
							);
						}
					}

					CellOut.outputs.push(OutputOut);
				}
			}

			Out.cells.push(CellOut);
		}
	}

	return Out;
});
