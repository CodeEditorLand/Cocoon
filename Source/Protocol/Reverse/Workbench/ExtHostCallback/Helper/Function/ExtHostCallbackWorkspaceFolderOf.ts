/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackWorkspaceFolderOf.ts: ExtHostCallbackWorkspaceFolderOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackWorkspaceFolderOf
 */

import { NormalizeUri } from "../../../../../InitData.js";

import ExtHostCallbackArgumentOf from "./ExtHostCallbackArgumentOf.js";

/** Reads the workspace-folder URI argument for an edit-session route. */

export default (Payload: any): any => {
	const Raw =
		ExtHostCallbackArgumentOf(Payload, 0, "workspaceFolder") ??
		ExtHostCallbackArgumentOf(Payload, 0, "folder") ??
		ExtHostCallbackArgumentOf(Payload, 0, "uri") ??
		(Array.isArray(Payload) ? Payload[0] : Payload);

	return NormalizeUri(Raw);
};
