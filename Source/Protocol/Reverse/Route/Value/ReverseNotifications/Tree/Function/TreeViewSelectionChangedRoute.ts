/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewSelectionChangedRoute.ts: TreeViewSelectionChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewSelectionChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import StringListOf from "../../../../../Core/Identity/Function/StringListOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";

/** Builds the `$treeView:selectionChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setSelectionAndFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewID = TreeViewIDOf(
				Payload,

				"$treeView:selectionChanged",

				"viewId",
			);

			const Handles =
				StringListOf(Payload?.selectedHandles ?? Payload?.selection) ??
				[];

			const FocusRaw = Payload?.focus ?? Payload?.focusedHandle;

			const FocusedHandle =
				typeof FocusRaw === "string" && FocusRaw.length > 0
					? FocusRaw
					: typeof FocusRaw === "number" && Number.isFinite(FocusRaw)
						? String(FocusRaw)
						: undefined;

			await ProxyOf(State, "ExtHostTreeViews").$setSelectionAndFocus(
				ViewID,

				Handles,

				FocusedHandle,
			);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	};
};
