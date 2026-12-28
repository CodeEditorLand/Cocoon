/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Function/SCMExecuteResourceCommandRoute.ts: SCMExecuteResourceCommandRoute.
 *
 * @module Protocol/Reverse/SCM/Function/SCMExecuteResourceCommandRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import { RecordEffect } from "@codeeditorland/common/Target/Function/EffectLedger.js";

import SCMArgumentOf from "./SCMArgumentOf.js";

import SCMCallbackHandleOf from "./SCMCallbackHandleOf.js";

/** Builds the `$executeResourceCommand` request route. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$executeResourceCommand",

		Run: (Payload: any, State: ReverseState) => {
			const Method = "$executeResourceCommand";

			const SourceControlHandle = SCMCallbackHandleOf(
				SCMArgumentOf(Payload, 0, [
					"handle",

					"sourceControlHandle",

					"scmHandle",
				]),

				Method,
			);

			const GroupHandle = SCMCallbackHandleOf(
				SCMArgumentOf(Payload, 1, ["groupHandle", "handleGroup"]),

				Method,
			);

			const ResourceHandle = SCMCallbackHandleOf(
				SCMArgumentOf(Payload, 2, ["resourceHandle", "resource"]),

				Method,
			);

			const RawFocus = SCMArgumentOf(Payload, 3, ["preserveFocus"]);

			const PreserveFocus =
				RawFocus === true || RawFocus === "true" || RawFocus === 1;

			const Result = ProxyOf(State, "ExtHostSCM").$executeResourceCommand(
				SourceControlHandle,

				GroupHandle,

				ResourceHandle,

				PreserveFocus,
			);

			// Runtime effect ledger: one CommandExecuted effect per SCM
			// resource command dispatched to the ext host, correlated by the
			// source-control and resource handles.
			const Correlation = `scm:${SourceControlHandle}:${ResourceHandle}`;

			RecordEffect("CommandExecuted", {
				id: Correlation,

				requestId: Correlation,
			});

			return Result;
		},

		Shape: "ExtHostSCM",
	};
};
