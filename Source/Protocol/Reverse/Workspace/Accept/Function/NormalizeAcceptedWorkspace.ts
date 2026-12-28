/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeAcceptedWorkspace.ts: NormalizeAcceptedWorkspace.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/NormalizeAcceptedWorkspace
 */

import NormalizeAcceptedWorkspaceFolder from "./NormalizeAcceptedWorkspaceFolder.js";

import NormalizeWorkspaceConfiguration from "./NormalizeWorkspaceConfiguration.js";

/** Normalizes a vanilla `IWorkspaceData` snapshot (`null` stays `null`). */

export default (Data: any): any => {

	if (!Data || typeof Data !== "object" || Array.isArray(Data)) return null;

	const Source: any = { ...Data };

	const Folders = (Array.isArray(Source.folders) ? Source.folders : [])
		.map((Folder: any, Position: number) =>
			NormalizeAcceptedWorkspaceFolder(Folder, Position),
		)
		.filter(Boolean);

	return {
		...Source,

		configuration: NormalizeWorkspaceConfiguration(Source.configuration),

		folders: Folders,

		id: typeof Source.id === "string" ? Source.id : "",

		isUntitled: Source.isUntitled === true,

		name: typeof Source.name === "string" ? Source.name : "",

		transient: Source.transient === true,
	};
};
