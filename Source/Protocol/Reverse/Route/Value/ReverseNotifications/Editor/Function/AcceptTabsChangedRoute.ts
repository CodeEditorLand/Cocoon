/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTabsChangedRoute.ts: AcceptTabsChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTabsChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TabGroupsOf from "../../../../../Editor/Function/TabGroupsOf.js";

/** Builds the `$acceptTabsChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptEditorTabModel",

		Run: async (Payload: any, State: ReverseState) => {
			const TabGroups = TabGroupsOf(Payload);

			if (TabGroups.length === 0) return undefined;

			await ProxyOf(State, "ExtHostEditorTabs").$acceptEditorTabModel(
				TabGroups,
			);

			return undefined;
		},

		Shape: "ExtHostEditorTabs",
	};
};
