/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Diagnostics/Function/AcceptDiagnosticsChangedRoute.ts: AcceptDiagnosticsChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Diagnostics/Function/AcceptDiagnosticsChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DiagnosticsMarkerDataOf from "../../../../../Diagnostics/Function/DiagnosticsMarkerDataOf.js";

/** Builds the `$acceptDiagnosticsChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptMarkersChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Markers = DiagnosticsMarkerDataOf(Payload);

			if (Markers.length === 0) return undefined;

			await ProxyOf(State, "ExtHostDiagnostics").$acceptMarkersChange(
				Markers,
			);

			return undefined;
		},

		Shape: "ExtHostDiagnostics",
	};
};
