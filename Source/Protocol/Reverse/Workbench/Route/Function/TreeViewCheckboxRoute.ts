/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/TreeViewCheckboxRoute.ts: TreeViewCheckboxRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/TreeViewCheckboxRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackViewIdOf from "../../Helper/Function/CallbackViewIdOf.js";

import CheckboxUpdatesOf from "../../Helper/Function/CheckboxUpdatesOf.js";

/** Tree-view checkbox-state route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$changeCheckboxState",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$changeCheckboxState";

			const ViewId = CallbackViewIdOf(Payload, Method);

			const Updates = CheckboxUpdatesOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$changeCheckboxState(ViewId, Updates);
		},

		Shape: "ExtHostTreeViews",
	};
};
