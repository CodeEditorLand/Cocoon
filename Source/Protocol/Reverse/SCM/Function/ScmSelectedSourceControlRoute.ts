/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/ScmSelectedSourceControlRoute.ts: ScmSelectedSourceControlRoute.
 *
 * @module Protocol/Reverse/SCM/Function/ScmSelectedSourceControlRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ScmArgumentOf from "./ScmArgumentOf.js";

import ScmSelectedHandleOf from "./ScmSelectedHandleOf.js";

/** Builds the `$setSelectedSourceControl` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setSelectedSourceControl",

		Run: (Payload: any, State: ReverseState) => {
			const Handle = ScmSelectedHandleOf(
				ScmArgumentOf(Payload, 0, [
					"handle",

					"selectedSourceControlHandle",

					"sourceControlHandle",
				]),
			);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$setSelectedSourceControl(Handle);
		},

		Shape: "ExtHostSCM",
	};
};
