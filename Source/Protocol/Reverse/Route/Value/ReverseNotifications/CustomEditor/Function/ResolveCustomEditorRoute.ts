/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/CustomEditor/Function/ResolveCustomEditorRoute.ts: ResolveCustomEditorRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/CustomEditor/Function/ResolveCustomEditorRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import CustomEditorResolveOf from "../../../../../CustomEditor/Function/CustomEditorResolveOf.js";

/** Builds the `ExtHostCustomEditors$resolveCustomEditor` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$resolveCustomEditor",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, Resource, ViewType } =
				CustomEditorResolveOf(
					Payload,

					"ExtHostCustomEditors$resolveCustomEditor",
				);

			await ProxyOf(State, "ExtHostCustomEditors").$resolveCustomEditor(
				Resource,

				Handle,

				ViewType,

				InitData,

				Position,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	};
};
