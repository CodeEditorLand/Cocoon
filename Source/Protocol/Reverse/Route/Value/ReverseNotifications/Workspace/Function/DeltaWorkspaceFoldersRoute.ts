/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Function/DeltaWorkspaceFoldersRoute.ts: DeltaWorkspaceFoldersRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Function/DeltaWorkspaceFoldersRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import WorkspaceDataOf from "../../../../../Workspace/Function/WorkspaceDataOf.js";
import WorkspaceMode from "../../../../../Workspace/Value/WorkspaceMode.js";

/** Builds the `$deltaWorkSpaceFolders` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const Workspace = WorkspaceDataOf(Payload, State);

			State.Workspace = Workspace;

			State.WorkspaceSeeded = true;

			await ProxyOf(State, "ExtHostWorkspace").$acceptWorkspaceData(
				Workspace,

				WorkspaceMode,
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	};
};
