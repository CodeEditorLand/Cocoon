/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/SeededWorkspace.ts: SeededWorkspace.
 *
 * @module Protocol/Reverse/Workspace/Function/SeededWorkspace
 */

import { ReadInitDataFile } from "../../../InitData.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import NormalizeWorkspaceData from "./NormalizeWorkspaceData.js";

/** Returns the workspace cached on `State`, seeding it once from init data. */

export default (State: ReverseState): any => {
	if (!State.WorkspaceSeeded) {
		State.WorkspaceSeeded = true;

		try {
			const InitData = ReadInitDataFile();

			State.Workspace = NormalizeWorkspaceData(
				InitData?.workspace ?? null,
			);
		} catch {
			State.Workspace = null;
		}
	}

	return State.Workspace;
};
