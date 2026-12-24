/**
 * # Cocoon/Source/Protocol/Reverse/Documents/FileOperation/Function/FileTargetsOf.ts: FileTargetsOf.
 *
 * @module Protocol/Reverse/Documents/FileOperation/Function/FileTargetsOf
 */

import RequiredUriOf from "../../Function/RequiredUriOf.js";

import FileOperationFilesOf from "./FileOperationFilesOf.js";

/** Builds vanilla `{ target }` entries for create/delete file operations. */

export default (Payload: any, Method: string): any[] => {
	return FileOperationFilesOf(Payload, Method).map((Each: any) => ({
		target: RequiredUriOf(
			Each && typeof Each === "object"
				? (Each.uri ?? Each.target ?? Each.resource ?? Each)
				: Each,

			Method,
		),
	}));
};
