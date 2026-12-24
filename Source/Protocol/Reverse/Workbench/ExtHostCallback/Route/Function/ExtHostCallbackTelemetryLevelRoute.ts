/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackTelemetryLevelRoute.ts: ExtHostCallbackTelemetryLevelRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackTelemetryLevelRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackLevelOf from "../../Helper/Function/ExtHostCallbackLevelOf.js";

/** Builds the `ExtHostTelemetry.$onDidChangeTelemetryLevel` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidChangeTelemetryLevel",

		Run: async (Payload: any, State: ReverseState) => {
			const Level = ExtHostCallbackLevelOf(
				ExtHostCallbackArgumentOf(Payload, 0, "level"),
			);

			const Telemetry = ProxyOf(State, "ExtHostTelemetry");

			Telemetry.$onDidChangeTelemetryLevel(Level);

			return undefined;
		},

		Shape: "ExtHostTelemetry",
	};
};
