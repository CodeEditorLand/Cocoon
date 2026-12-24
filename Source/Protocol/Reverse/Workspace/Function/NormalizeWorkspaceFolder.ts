/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/NormalizeWorkspaceFolder.ts: NormalizeWorkspaceFolder.
 *
 * @module Protocol/Reverse/Workspace/Function/NormalizeWorkspaceFolder
 */

import { NormalizeUri } from "../../../InitData.js";

/** Normalizes one workspace folder wire entry (`{ index, name, uri }`). */

export default (Folder: any): any => {
	if (!Folder || typeof Folder !== "object") return Folder;

	return {
		...Folder,

		index: typeof Folder.index === "number" ? Folder.index : 0,

		name: typeof Folder.name === "string" ? Folder.name : "",

		uri: NormalizeUri(Folder.uri),
	};
};
