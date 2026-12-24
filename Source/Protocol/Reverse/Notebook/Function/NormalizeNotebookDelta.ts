/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/NormalizeNotebookDelta.ts: NormalizeNotebookDelta.
 *
 * @module Protocol/Reverse/Notebook/Function/NormalizeNotebookDelta
 */

import NormalizeNotebookData from "./NormalizeNotebookData.js";

/** Normalizes the `addedDocuments` cells of a document/editors delta. */

export default (async (Delta: any): Promise<any> => {
	if (!Delta || typeof Delta !== "object") return Delta;

	if (Array.isArray(Delta.addedDocuments)) {
		const Out: Record<string, any> = { ...Delta };

		Out.addedDocuments = [];

		for (const Document of Delta.addedDocuments) {
			Out.addedDocuments.push(await NormalizeNotebookData(Document));
		}

		return Out;
	}

	if (Array.isArray(Delta.cells)) {
		return NormalizeNotebookData(Delta);
	}

	return Delta;
});
