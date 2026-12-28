/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMInputBoxValueRoute.ts: SCMInputBoxValueRoute.
 *
 * @module Protocol/Reverse/SCM/Function/SCMInputBoxValueRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import SCMArgumentOf from "./SCMArgumentOf.js";

import SCMCallbackHandleOf from "./SCMCallbackHandleOf.js";

/** Builds the `$onInputBoxValueChange` route. */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$onInputBoxValueChange",

		Run: (Payload: any, State: ReverseState) => {
			const Handle = SCMCallbackHandleOf(
				SCMArgumentOf(Payload, 0, [
					"handle",

					"sourceControlHandle",

					"scmHandle",
				]),

				"$onInputBoxValueChange",
			);

			const RawValue = SCMArgumentOf(Payload, 1, ["value"]);

			const Value =
				typeof RawValue === "string"
					? RawValue
					: String(RawValue ?? "");

			return ProxyOf(State, "ExtHostSCM").$onInputBoxValueChange(
				Handle,

				Value,
			);
		},

		Shape: "ExtHostSCM",
	};
};
