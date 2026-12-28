/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeAcceptedWorkspaceFolder.ts: NormalizeAcceptedWorkspaceFolder.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/NormalizeAcceptedWorkspaceFolder
 */

import NormalizeWorkspaceURIValue from "./NormalizeWorkspaceURIValue.js";

/** Normalizes one workspace folder entry (`undefined` when its URI is invalid). */

export default (
	Folder: any,

	Position: number,
): any => {

	if (!Folder || typeof Folder !== "object") return undefined;

	const URI = NormalizeWorkspaceURIValue(Folder.uri);

	if (
		!URI ||
		typeof URI !== "object" ||
		typeof URI.scheme !== "string" ||
		typeof URI.path !== "string"
	) {
		return undefined;
	}

	return {
		index:
			typeof Folder.index === "number" && Number.isFinite(Folder.index)

				? Folder.index
				: Position,

		name: typeof Folder.name === "string" ? Folder.name : "",

		uri: URI,
	};
};
