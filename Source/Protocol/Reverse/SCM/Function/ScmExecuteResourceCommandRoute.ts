/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/ScmExecuteResourceCommandRoute.ts: ScmExecuteResourceCommandRoute.
 *
 * @module Protocol/Reverse/SCM/Function/ScmExecuteResourceCommandRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ScmArgumentOf from "./ScmArgumentOf.js";

import ScmCallbackHandleOf from "./ScmCallbackHandleOf.js";

/** Builds the `$executeResourceCommand` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$executeResourceCommand",

		Run: (Payload: any, State: ReverseState) => {
			const Method = "$executeResourceCommand";

			const SourceControlHandle = ScmCallbackHandleOf(
				ScmArgumentOf(Payload, 0, [
					"handle",

					"sourceControlHandle",

					"scmHandle",
				]),

				Method,
			);

			const GroupHandle = ScmCallbackHandleOf(
				ScmArgumentOf(Payload, 1, ["groupHandle", "handleGroup"]),

				Method,
			);

			const ResourceHandle = ScmCallbackHandleOf(
				ScmArgumentOf(Payload, 2, ["resourceHandle", "resource"]),

				Method,
			);

			const RawFocus = ScmArgumentOf(Payload, 3, ["preserveFocus"]);

			const PreserveFocus =
				RawFocus === true || RawFocus === "true" || RawFocus === 1;

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$executeResourceCommand(
				SourceControlHandle,

				GroupHandle,

				ResourceHandle,

				PreserveFocus,
			);
		},

		Shape: "ExtHostSCM",
	};
};
