/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/ApplyAcceptedWorkspace.ts: ApplyAcceptedWorkspace.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/ApplyAcceptedWorkspace
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import type ReverseWorkspacePhase from "../../../Contract/Type/ReverseWorkspacePhase.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import WorkspaceMirrorOf from "../../Function/WorkspaceMirrorOf.js";

import WorkspaceAcceptSignature from "./WorkspaceAcceptSignature.js";

/** Applies one normalized workspace snapshot, suppressing duplicate accepts. */

const Fn = async function (State: ReverseState,

	Workspace: any,

	Mode: number,

	Phase: ReverseWorkspacePhase,): Promise<void> {
	const Mirror = WorkspaceMirrorOf(State);

	const Signature = WorkspaceAcceptSignature(Workspace, Mode);

	if (Mirror.Signature === Signature) {
		// The other sender (Mountain delta vs workbench snapshot) already
		// delivered this folder set/configuration/mode: acknowledge without a
		// second ext-host accept, but complete the state machine.
		Mirror.Mode = Mode;

		Mirror.Phase = Phase;

		return;
	}

	const PreviousMode = Mirror.Mode;

	const PreviousPhase = Mirror.Phase;

	const PreviousSignature = Mirror.Signature;

	const PreviousWorkspace = State.Workspace;

	const PreviousSeeded = State.WorkspaceSeeded;

	if (Mirror.Phase === "Unloaded") {
		Mirror.Phase = "WorkspaceLoaded";
	}

	Mirror.Mode = Mode;

	Mirror.Phase = Phase;

	Mirror.Signature = Signature;

	State.Workspace = Workspace;

	State.WorkspaceSeeded = true;

	try {
		const ExtHostWorkspace = ProxyOf(State, "ExtHostWorkspace");

		await ExtHostWorkspace.$acceptWorkspaceData(Workspace, Mode);
	} catch (Failure: unknown) {
		Mirror.Mode = PreviousMode;

		Mirror.Phase = PreviousPhase;

		Mirror.Signature = PreviousSignature;

		State.Workspace = PreviousWorkspace;

		State.WorkspaceSeeded = PreviousSeeded;

		throw Failure;
	}
};

export default Fn;
