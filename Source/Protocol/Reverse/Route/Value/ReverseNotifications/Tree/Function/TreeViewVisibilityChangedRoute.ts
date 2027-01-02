/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewVisibilityChangedRoute.ts: TreeViewVisibilityChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewVisibilityChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";

/** Builds the `$treeView:visibilityChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setVisible",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewID = TreeViewIDOf(
				Payload,

				"$treeView:visibilityChanged",

				"viewId",
			);

			const Visible = Payload?.visible === true;

			await ProxyOf(State, "ExtHostTreeViews").$setVisible(
				ViewID,

				Visible,
			);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	};
};
