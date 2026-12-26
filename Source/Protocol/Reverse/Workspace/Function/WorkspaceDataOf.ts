/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/WorkspaceDataOf.ts: WorkspaceDataOf.
 *
 * @module Protocol/Reverse/Workspace/Function/WorkspaceDataOf
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import NormalizeWorkspaceData from "./NormalizeWorkspaceData.js";

import NormalizeWorkspaceFolder from "./NormalizeWorkspaceFolder.js";

import SeededWorkspace from "./SeededWorkspace.js";

import URIKey from "./URIKey.js";

/** Computes the full `IWorkspaceData` for a `$deltaWorkSpaceFolders` payload. */

export default (Payload: any, State: ReverseState): any => {

	if (Payload && Object.prototype.hasOwnProperty.call(Payload, "workspace")) {
		return NormalizeWorkspaceData(Payload.workspace);
	}

	const Current = SeededWorkspace(State);

	const Removed = new Set<string>(
		(Array.isArray(Payload?.removed) ? Payload.removed : []).map(
			(Folder: any) => URIKey(Folder?.uri),
		),
	);

	const Folders: any[] = (
		Array.isArray(Current?.folders) ? Current.folders : []
	)
		.filter((Folder: any) => !Removed.has(URIKey(Folder?.uri)))
		.map((Folder: any) => ({ ...Folder }));

	const Existing = new Set<string>(
		Folders.map((Folder: any) => URIKey(Folder.uri)),
	);

	for (const Added of Array.isArray(Payload?.added) ? Payload.added : []) {
		const Folder = NormalizeWorkspaceFolder(Added);

		const Key = URIKey(Folder?.uri);

		if (Existing.has(Key)) continue;

		Existing.add(Key);

		Folders.push(Folder);
	}

	Folders.forEach((Folder: any, Index: number) => {
		Folder.index = Index;
	});

	if (!Current && Folders.length === 0) return null;

	const Base = Current ?? {};

	return NormalizeWorkspaceData({
		...Base,

		configuration: Base.configuration ?? null,

		folders: Folders,

		id: Base.id ?? "",

		isUntitled: Base.isUntitled ?? true,

		name: Base.name ?? Folders[0]?.name ?? "",

		transient: Base.transient ?? false,
	});
};
