/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackAcceptValueRoute.ts: ExtHostCallbackAcceptValueRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackAcceptValueRoute
 */

import { GrpcError, GrpcStatus } from "../../../../../Server.js";

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackBoolOf from "../../Helper/Function/ExtHostCallbackBoolOf.js";

import ExtHostCallbackRawStateOf from "../../Helper/Function/ExtHostCallbackRawStateOf.js";

import ExtHostCallbackTextOf from "../../Helper/Function/ExtHostCallbackTextOf.js";

/** Builds the shared `ExtHostStorage.$acceptValue` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptValue",

		Run: async (Payload: any, State: ReverseState) => {
			const Shared = ExtHostCallbackBoolOf(
				ExtHostCallbackArgumentOf(Payload, 0, "shared"),

				false,
			);

			const Key = ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 1, "key"),
			);

			if (Key.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingKey:acceptValue",
				);
			}

			const Raw = ExtHostCallbackArgumentOf(Payload, 2, "value");

			const Storage = ProxyOf(State, "ExtHostStorage");

			Storage.$acceptValue(
				Shared,

				Key,

				ExtHostCallbackRawStateOf(Raw),
			);

			return undefined;
		},

		Shape: "ExtHostStorage",
	};
};
