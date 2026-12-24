/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackEditSessionIdentifierRoute.ts: ExtHostCallbackEditSessionIdentifierRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackEditSessionIdentifierRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackWorkspaceFolderOf from "../../Helper/Function/ExtHostCallbackWorkspaceFolderOf.js";

/** Builds the `ExtHostWorkspace.$getEditSessionIdentifier` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getEditSessionIdentifier",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = ExtHostCallbackWorkspaceFolderOf(Payload);

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$getEditSessionIdentifier(
				Folder,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostWorkspace",
	};
};
