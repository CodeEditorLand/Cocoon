/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackAcceptValueRoute.ts: ExtHostCallbackAcceptValueRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackAcceptValueRoute
 */

import EncodeStorageValue from "@codeeditorland/common/Target/Function/EncodeStorageValue.js";

import { gRPCError, gRPCStatus } from "../../../../../Server.js";

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackBoolOf from "../../Helper/Function/ExtHostCallbackBoolOf.js";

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
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingKey:acceptValue",
				);
			}

			const Raw = ExtHostCallbackArgumentOf(Payload, 2, "value");

			ProxyOf(State, "ExtHostStorage").$acceptValue(
				Shared,

				Key,

				// Shared encoder emits JSON text for every JSON value (including
				// strings); a non-storable value is persisted as JSON null.
				EncodeStorageValue(Raw) ?? "null",
			);

			return undefined;
		},

		Shape: "ExtHostStorage",
	};
};
