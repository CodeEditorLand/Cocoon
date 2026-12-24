/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackEditSessionMatchRoute.ts: ExtHostCallbackEditSessionMatchRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackEditSessionMatchRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackWorkspaceFolderOf from "../../Helper/Function/ExtHostCallbackWorkspaceFolderOf.js";

/** Builds the `ExtHostWorkspace.$provideEditSessionIdentityMatch` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideEditSessionIdentityMatch",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = ExtHostCallbackWorkspaceFolderOf(Payload);

			const Identity1 = ExtHostCallbackArgumentOf(
				Payload,

				1,

				"identity1",
			);

			const Identity2 = ExtHostCallbackArgumentOf(
				Payload,

				2,

				"identity2",
			);

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$provideEditSessionIdentityMatch(
				Folder,

				Identity1,

				Identity2,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostWorkspace",
	};
};
