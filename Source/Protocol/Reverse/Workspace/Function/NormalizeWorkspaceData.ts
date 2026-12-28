/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/NormalizeWorkspaceData.ts: NormalizeWorkspaceData.
 *
 * @module Protocol/Reverse/Workspace/Function/NormalizeWorkspaceData
 */

import { NormalizeURI } from "../../../InitData.js";

import NormalizeWorkspaceFolder from "./NormalizeWorkspaceFolder.js";

/** Normalizes a vanilla `IWorkspaceData` payload (`null` when absent). */

export default (Data: any): any => {

	if (!Data || typeof Data !== "object" || Array.isArray(Data)) return null;

	const Workspace: any = { ...Data };

	Workspace.folders = Array.isArray(Workspace.folders)

		? Workspace.folders.map(NormalizeWorkspaceFolder)

		: [];

	if (typeof Workspace.configuration === "string") {
		Workspace.configuration = NormalizeURI(Workspace.configuration);
	}

	return Workspace;
};
