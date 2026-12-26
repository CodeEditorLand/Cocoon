/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/TreeViewCheckboxRoute.ts: TreeViewCheckboxRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/TreeViewCheckboxRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackViewIDOf from "../../Helper/Function/CallbackViewIDOf.js";

import CheckboxUpdatesOf from "../../Helper/Function/CheckboxUpdatesOf.js";

/** Tree-view checkbox-state route (notification). */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$changeCheckboxState",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewID = CallbackViewIDOf(Payload, "$changeCheckboxState");

			const Updates = CheckboxUpdatesOf(Payload);

			await ProxyOf(State, "ExtHostTreeViews").$changeCheckboxState(
				ViewID,

				Updates,
			);
		},

		Shape: "ExtHostTreeViews",
	};
};
