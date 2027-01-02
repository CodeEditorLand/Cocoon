/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideArtifactGroupsRoute.ts: SCMProvideArtifactGroupsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideArtifactGroupsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `scm.provideArtifactGroups` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideArtifactGroups",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SCMHandleOf(Payload, "scm.provideArtifactGroups");

			return ProxyOf(State, "ExtHostSCM").$provideArtifactGroups(
				Handle,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	};
};
