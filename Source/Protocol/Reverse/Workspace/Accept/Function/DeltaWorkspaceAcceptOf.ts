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

	State: ReverseState,): { Workspace: any; Mode: number; Phase: ReverseWorkspacePhase } => {
	const Mirror = WorkspaceMirrorOf(State);

	const Mode = WorkspaceModeOf(Payload?.mode, Mirror.Mode);

	const Workspace = NormalizeAcceptedWorkspace(
		WorkspaceDataOf(Payload, State),
	);

	const Added = Array.isArray(Payload?.added) && Payload.added.length > 0;

	const Removed =
		Array.isArray(Payload?.removed) && Payload.removed.length > 0;

	const HasSnapshot =
		Payload &&
		typeof Payload === "object" &&
		Object.prototype.hasOwnProperty.call(Payload, "workspace");

	// `WorkspaceDataOf` removes first and appends additions, so an addition
	// wins when one delta carries both lists.
	const Phase: ReverseWorkspacePhase = Added
		? "FolderAdded"
		: Removed
			? "FolderRemoved"
			: HasSnapshot
				? "WorkspaceDataAccepted"
				: "WorkspaceLoaded";

	return { Mode, Phase, Workspace };
};
