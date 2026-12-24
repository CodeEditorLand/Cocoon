/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackWillCreateEditSessionRoute.ts: ExtHostCallbackWillCreateEditSessionRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/EditSession/Function/ExtHostCallbackWillCreateEditSessionRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackWorkspaceFolderOf from "../../Helper/Function/ExtHostCallbackWorkspaceFolderOf.js";

/** Builds the `ExtHostWorkspace.$onWillCreateEditSessionIdentity` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$onWillCreateEditSessionIdentity",

		Run: async (Payload: any, State: ReverseState) => {
			const Folder = ExtHostCallbackWorkspaceFolderOf(Payload);

			const RawTimeout = ExtHostCallbackArgumentOf(
				Payload,

				1,

				"timeout",
			);

			const Timeout =
				typeof RawTimeout === "number" && Number.isFinite(RawTimeout)
					? RawTimeout
					: 10_000;

			const Workspace = ProxyOf(State, "ExtHostWorkspace");

			return Workspace.$onWillCreateEditSessionIdentity(
				Folder,

				CancellationTokenStub,

				Timeout,
			);
		},

		Shape: "ExtHostWorkspace",
	};
};
