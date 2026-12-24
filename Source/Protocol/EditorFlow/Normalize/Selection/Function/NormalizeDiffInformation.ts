/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/NormalizeDiffInformation.ts: NormalizeDiffInformation.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/NormalizeDiffInformation
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import NormalizeRequiredUri from "../../Editor/Function/NormalizeRequiredUri.js";

import DiffLineChangeOf from "./DiffLineChangeOf.js";

/** Normalizes vanilla `ITextEditorDiffInformation[] | undefined`. */

export default (Value: any, Method: string): any => {
	if (Value === undefined || Value === null) return undefined;

	if (!Array.isArray(Value)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
		);
	}

	return Value.map((Entry: any) => {
		if (!Entry || typeof Entry !== "object" || Array.isArray(Entry)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
			);
		}

		const Original = NormalizeRequiredUri(
			Entry.original ?? Entry.originalUri,

			Method,
		);

		const Modified = NormalizeRequiredUri(
			Entry.modified ?? Entry.modifiedUri,

			Method,
		);

		const Changes = Array.isArray(Entry.changes)
			? Entry.changes.map((Each: any) => DiffLineChangeOf(Each, Method))
			: [];

		return {
			changes: Changes,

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
