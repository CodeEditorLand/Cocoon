/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackInitializeTelemetryRoute.ts: ExtHostCallbackInitializeTelemetryRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackInitializeTelemetryRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackBoolOf from "../../Helper/Function/ExtHostCallbackBoolOf.js";

import ExtHostCallbackLevelOf from "../../Helper/Function/ExtHostCallbackLevelOf.js";

/** Builds the `ExtHostTelemetry.$initializeTelemetryLevel` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$initializeTelemetryLevel",

		Run: async (Payload: any, State: ReverseState) => {
			const Level = ExtHostCallbackLevelOf(
				ExtHostCallbackArgumentOf(Payload, 0, "level"),
			);

			const Supports = ExtHostCallbackBoolOf(
				ExtHostCallbackArgumentOf(Payload, 1, "supportsTelemetry"),

				false,
			);

			const RawConfig = ExtHostCallbackArgumentOf(
				Payload,

				2,

				"productConfig",
			);

			const ProductConfig =
				RawConfig && typeof RawConfig === "object"
					? {
							error: RawConfig.error !== false,

							usage: RawConfig.usage !== false,
						}
					: { error: true, usage: true };

			const Telemetry = ProxyOf(State, "ExtHostTelemetry");

			Telemetry.$initializeTelemetryLevel(
				Level,

				Supports,

				ProductConfig,
			);

			return undefined;
		},

		Shape: "ExtHostTelemetry",
	};
};
