/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceAcceptSignature.ts: WorkspaceAcceptSignature.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceAcceptSignature
 */

import StableConfigurationJSON from "../../../Configuration/Function/StableConfigurationJSON.js";

import WorkspaceURIKey from "./WorkspaceURIKey.js";

/** Canonical key of the accepted workspace folders, configuration and mode. */

export default (Workspace: any, Mode: number): string => {

	const Configuration = Workspace?.configuration ?? null;

	const Folders = Array.isArray(Workspace?.folders) ? Workspace.folders : [];

	const Key: any = {
		configuration: Configuration ? WorkspaceURIKey(Configuration) : null,

		folders: Folders.map((Folder: any) => ({
			index: typeof Folder?.index === "number" ? Folder.index : 0,

			name: typeof Folder?.name === "string" ? Folder.name : "",

			uri: WorkspaceURIKey(Folder?.uri),
		})),

		mode: Mode,
	};

	// For multi-root/untitled workspaces the untitled flag changes the ext-host
	// `workspaceFile` (it synthesizes an untitled URI). A folder-only workspace
	// has no configuration, so the flag does not affect the extension API.
	if (Configuration) Key.isUntitled = Workspace?.isUntitled === true;

	return StableConfigurationJSON(Key);
};
