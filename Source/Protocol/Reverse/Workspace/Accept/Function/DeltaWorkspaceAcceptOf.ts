/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/DeltaWorkspaceAcceptOf.ts: DeltaWorkspaceAcceptOf.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/DeltaWorkspaceAcceptOf
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import type ReverseWorkspacePhase from "../../../Contract/Type/ReverseWorkspacePhase.js";

import WorkspaceDataOf from "../../Function/WorkspaceDataOf.js";

import WorkspaceMirrorOf from "../../Function/WorkspaceMirrorOf.js";

import NormalizeAcceptedWorkspace from "./NormalizeAcceptedWorkspace.js";

import WorkspaceModeOf from "./WorkspaceModeOf.js";

/** Extracts the full workspace, mode and phase for `$deltaWorkSpaceFolders`. */

export default (
	Payload: any,

	State: ReverseState,
): { Workspace: any; Mode: number; Phase: ReverseWorkspacePhase } => {

	const Mode = WorkspaceModeOf(Payload?.mode, WorkspaceMirrorOf(State).Mode);

	const Workspace = NormalizeAcceptedWorkspace(
		WorkspaceDataOf(Payload, State),
	);

	// `WorkspaceDataOf` removes first and appends additions, so an addition
	// wins when one delta carries both lists.
	const Phase: ReverseWorkspacePhase =
		Array.isArray(Payload?.added) && Payload.added.length > 0
			? "FolderAdded"
			: Array.isArray(Payload?.removed) && Payload.removed.length > 0
				? "FolderRemoved"
				: Payload &&
					  typeof Payload === "object" &&
					  Object.prototype.hasOwnProperty.call(Payload, "workspace")

					? "WorkspaceDataAccepted"
					: "WorkspaceLoaded";

	return { Mode, Phase, Workspace };
};
