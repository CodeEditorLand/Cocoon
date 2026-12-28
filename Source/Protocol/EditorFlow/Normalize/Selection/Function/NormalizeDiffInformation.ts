/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/NormalizeDiffInformation.ts: NormalizeDiffInformation.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/NormalizeDiffInformation
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import NormalizeRequiredURI from "../../../../Reverse/Documents/Function/RequiredURIOf.js";

import DiffLineChangeOf from "./DiffLineChangeOf.js";

/** Normalizes vanilla `ITextEditorDiffInformation[] | undefined`. */

export default (Value: any, Method: string): any => {

	if (Value === undefined || Value === null) return undefined;

	if (!Array.isArray(Value)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
		);
	}

	return Value.map((Entry: any) => {
		if (!Entry || typeof Entry !== "object" || Array.isArray(Entry)) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
			);
		}

		const Original = NormalizeRequiredURI(
			Entry.original ?? Entry.originalUri,

			Method,
		);

		const Modified = NormalizeRequiredURI(
			Entry.modified ?? Entry.modifiedUri,

			Method,
		);

		return {
			changes: Array.isArray(Entry.changes)

				? Entry.changes.map((Each: any) =>
						DiffLineChangeOf(Each, Method),
					)

				: [],

			documentVersion:
				typeof Entry.documentVersion === "number" &&
				Number.isFinite(Entry.documentVersion)

					? Entry.documentVersion
					: 0,

			modified: Modified,

			original: Original,
		};
	});
};
