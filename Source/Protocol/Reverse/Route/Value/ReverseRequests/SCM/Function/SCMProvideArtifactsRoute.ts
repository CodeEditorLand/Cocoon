/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideArtifactsRoute.ts: SCMProvideArtifactsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideArtifactsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `scm.provideArtifacts` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideArtifacts",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SCMHandleOf(Payload, "scm.provideArtifacts");

			const Group =
				Payload?.group ??
				Payload?.groupId ??
				Payload?.groupHandle ??
				"";

			return ProxyOf(State, "ExtHostSCM").$provideArtifacts(
				Handle,

				Group,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	};
};
