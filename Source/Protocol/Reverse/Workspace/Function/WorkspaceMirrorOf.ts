/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/WorkspaceMirrorOf.ts: WorkspaceMirrorOf.
 *
 * @module Protocol/Reverse/Workspace/Function/WorkspaceMirrorOf
 */

import { ReadInitDataFile } from "../../../InitData.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import type ReverseWorkspaceMirror from "../../Contract/Interface/ReverseWorkspaceMirror.js";

import NormalizeAcceptedWorkspace from "../Accept/Function/NormalizeAcceptedWorkspace.js";

import WorkspaceAcceptSignature from "../Accept/Function/WorkspaceAcceptSignature.js";

import WorkspaceMirrors from "../State/WorkspaceMirrors.js";

import WorkspaceMode from "../Value/WorkspaceMode.js";

/** Returns (creating on first use) the workspace mirror for `State`. */

export default (State: ReverseState): ReverseWorkspaceMirror => {

	let Mirror = WorkspaceMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			Mode: WorkspaceMode,

			Phase: "Unloaded",

			Signature: undefined,
		};

		// `Drive` initialized the ext host from `LAND_INIT_DATA_FILE` with
		// mode 1 (`$initializeWorkspace`). Remember that snapshot so the first
		// matching workbench `$acceptWorkspaceData` is acknowledged instead of
		// firing a second `onDidChangeWorkspace`.
		try {
			const InitData = ReadInitDataFile();

			const Initial = NormalizeAcceptedWorkspace(
				InitData?.workspace ?? null,
			);

			State.Workspace = Initial;

			State.WorkspaceSeeded = true;

			if (InitData !== undefined) {
				Mirror.Phase = "WorkspaceLoaded";

				Mirror.Signature = WorkspaceAcceptSignature(
					Initial,

					Mirror.Mode,
				);
			}
		} catch {
			/* swallow-policy: justified expected init-data read fallback */
		}

		WorkspaceMirrors.set(State, Mirror);
	}

	return Mirror;
};
