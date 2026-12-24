/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/ScmInputBoxValueRoute.ts: ScmInputBoxValueRoute.
 *
 * @module Protocol/Reverse/SCM/Function/ScmInputBoxValueRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ScmArgumentOf from "./ScmArgumentOf.js";

import ScmCallbackHandleOf from "./ScmCallbackHandleOf.js";

/** Builds the `$onInputBoxValueChange` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onInputBoxValueChange",

		Run: (Payload: any, State: ReverseState) => {
			const Method = "$onInputBoxValueChange";

			const Handle = ScmCallbackHandleOf(
				ScmArgumentOf(Payload, 0, [
					"handle",

					"sourceControlHandle",

					"scmHandle",
				]),

				Method,
			);

			const RawValue = ScmArgumentOf(Payload, 1, ["value"]);

			const Value =
				typeof RawValue === "string"
					? RawValue
					: String(RawValue ?? "");

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$onInputBoxValueChange(Handle, Value);
		},

		Shape: "ExtHostSCM",
	};
};
