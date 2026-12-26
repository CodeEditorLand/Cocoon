/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Route/WorkspaceAcceptanceRoutes.ts: WorkspaceAcceptanceRoutes.
 *
 * @module Protocol/Reverse/Workspace/Route/WorkspaceAcceptanceRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ApplyAcceptedWorkspace from "../Accept/Function/ApplyAcceptedWorkspace.js";

import DeltaWorkspaceAcceptOf from "../Accept/Function/DeltaWorkspaceAcceptOf.js";

import WorkspaceAcceptPayloadOf from "../Accept/Function/WorkspaceAcceptPayloadOf.js";

/** Appended workspace notification routes. */

const WorkspaceAcceptanceRoutes: Record<string, ReverseRoute> = {

	$acceptWorkspaceData: {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const { Workspace, Mode } = WorkspaceAcceptPayloadOf(
				Payload,

				State,
			);

			await ApplyAcceptedWorkspace(
				State,

				Workspace,

				Mode,

				"WorkspaceDataAccepted",
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},

	$deltaWorkSpaceFolders: {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const { Workspace, Mode, Phase } = DeltaWorkspaceAcceptOf(
				Payload,

				State,
			);

			await ApplyAcceptedWorkspace(State, Workspace, Mode, Phase);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},
};

export default WorkspaceAcceptanceRoutes;
