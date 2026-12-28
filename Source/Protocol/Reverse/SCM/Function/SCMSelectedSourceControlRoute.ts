/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMSelectedSourceControlRoute.ts: SCMSelectedSourceControlRoute.
 *
 * @module Protocol/Reverse/SCM/Function/SCMSelectedSourceControlRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import SCMArgumentOf from "./SCMArgumentOf.js";

import SCMSelectedHandleOf from "./SCMSelectedHandleOf.js";

/** Builds the `$setSelectedSourceControl` route. */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$setSelectedSourceControl",

		Run: (Payload: any, State: ReverseState) => {
			const Handle = SCMSelectedHandleOf(
				SCMArgumentOf(Payload, 0, [
					"handle",

					"selectedSourceControlHandle",

					"sourceControlHandle",
				]),
			);

			return ProxyOf(State, "ExtHostSCM").$setSelectedSourceControl(
				Handle,
			);
		},

		Shape: "ExtHostSCM",
	};
};
