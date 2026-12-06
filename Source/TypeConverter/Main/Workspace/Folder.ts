/**
 * @module WorkspaceFolder
 * @description Converts `vscode.WorkspaceFolder` to its DTO representation.
 */

import type { IWorkspaceFolderData } from "@codeeditorland/output/Target/Microsoft/VSCode/vs/platform/workspace/common/workspace.js";
import type { WorkspaceFolder } from "vscode";

import { ToAPI as URIToAPI } from "../URI.js";

export const FromDTO = (DTO: IWorkspaceFolderData): WorkspaceFolder => {
	return {
		uri: URIToAPI(DTO.uri),

		name: DTO.name,

		index: DTO.index,
	};
};
