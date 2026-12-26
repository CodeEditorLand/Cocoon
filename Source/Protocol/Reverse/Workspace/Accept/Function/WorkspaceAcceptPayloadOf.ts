/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceAcceptPayloadOf.ts: WorkspaceAcceptPayloadOf.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceAcceptPayloadOf
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import WorkspaceDataOf from "../../Function/WorkspaceDataOf.js";

import WorkspaceMirrorOf from "../../Function/WorkspaceMirrorOf.js";

import NormalizeAcceptedWorkspace from "./NormalizeAcceptedWorkspace.js";

import WorkspaceModeOf from "./WorkspaceModeOf.js";

/** Extracts the snapshot workspace and mode for `$acceptWorkspaceData`. */

const Fn = function (
	Payload: any,

	State: ReverseState,
): { Workspace: any; Mode: number } {

	let Raw = Payload;

	// Unwrap the ext-host RPC `{ arguments | args: ... }` envelope.
	for (let Depth = 0; Depth < 4; Depth++) {
		if (
			Raw &&
			typeof Raw === "object" &&
			!Array.isArray(Raw) &&
			(Raw.arguments !== undefined || Raw.args !== undefined)
		) {
			const Inner =
				Raw.arguments !== undefined ? Raw.arguments : Raw.args;

			if (Inner && (Array.isArray(Inner) || typeof Inner === "object")) {
				Raw = Inner;

				continue;
			}
		}

		break;
	}

	const Mirror = WorkspaceMirrorOf(State);

	let Candidate: any;

	let ModeRaw: any;

	if (Array.isArray(Raw)) {
		Candidate = Raw[0];

		ModeRaw = Raw[1];
	} else if (Raw === null || Raw === undefined) {
		Candidate = null;
	} else if (typeof Raw === "object") {
		if (Object.prototype.hasOwnProperty.call(Raw, "workspaceData")) {
			Candidate = Raw.workspaceData;

			ModeRaw = Raw.mode;
		} else if (
			Object.prototype.hasOwnProperty.call(Raw, "added") ||
			Object.prototype.hasOwnProperty.call(Raw, "removed")
		) {
			// A delta payload forwarded to the snapshot route: apply the same
			// folder delta to the cached workspace.
			Candidate = WorkspaceDataOf(Raw, State);

			ModeRaw = Raw.mode;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "workspace")) {
			Candidate = Raw.workspace;

			ModeRaw = Raw.mode;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "data")) {
			Candidate = Raw.data;

			ModeRaw = Raw.mode;
		} else {
			Candidate = Raw;

			ModeRaw = Raw.mode;
		}
	} else {
		Candidate = Raw;
	}

	return {
		Mode: WorkspaceModeOf(ModeRaw, Mirror.Mode),

		Workspace: NormalizeAcceptedWorkspace(Candidate),
	};
};

export default Fn;
