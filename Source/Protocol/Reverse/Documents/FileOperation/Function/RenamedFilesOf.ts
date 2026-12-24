/**
 * # Cocoon/Source/Protocol/Reverse/Documents/FileOperation/Function/RenamedFilesOf.ts: RenamedFilesOf.
 *
 * @module Protocol/Reverse/Documents/FileOperation/Function/RenamedFilesOf
 */

import RequiredUriOf from "../../Function/RequiredUriOf.js";

import FileOperationFilesOf from "./FileOperationFilesOf.js";

/** Builds vanilla `{ source, target }` entries for move/rename file operations. */

export default (Payload: any, Method: string): any[] => {
	return FileOperationFilesOf(Payload, Method).map((Each: any) => ({
		source: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.oldUri ?? Each.source ?? Each.from)
				: undefined,

			Method,
		),

		target: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.newUri ?? Each.target ?? Each.to)
				: undefined,

			Method,
		),
	}));
};
