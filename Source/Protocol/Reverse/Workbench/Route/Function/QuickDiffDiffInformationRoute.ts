/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/QuickDiffDiffInformationRoute.ts: QuickDiffDiffInformationRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/QuickDiffDiffInformationRoute
 */

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackArgumentOf from "../../Helper/Function/CallbackArgumentOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Helper/Function/CallbackHandleOf.js";

/** Quick-diff diff-information route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptSourceControlDiffInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptSourceControlDiffInformation";

			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				Method,
			);

			let DiffInformation = CallbackArgumentOf(
				Payload,

				1,

				"diffInformation",
			);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			// Accept string URIs from Mountain/Sky and normalize them to the
			// `UriComponents` the compiled `ExtHostQuickDiff` revives.
			if (
				DiffInformation &&
				typeof DiffInformation === "object" &&
				!Array.isArray(DiffInformation)
			) {
				const Normalized = { ...DiffInformation };

				if (typeof Normalized.original === "string") {
					Normalized.original = NormalizeUri(Normalized.original);
				}

				if (typeof Normalized.modified === "string") {
					Normalized.modified = NormalizeUri(Normalized.modified);
				}

				DiffInformation = Normalized;
			}

			await QuickDiff.$acceptSourceControlDiffInformation(
				Handle,

				DiffInformation === null ? undefined : DiffInformation,
			);
		},

		Shape: "ExtHostQuickDiff",
	};
};
