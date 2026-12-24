/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/DataChannelReceiveRoute.ts: DataChannelReceiveRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/DataChannelReceiveRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackArgumentOf from "../../Helper/Function/CallbackArgumentOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

/** Data-channel receive route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidReceiveData",

		Run: async (Payload: any, State: ReverseState) => {
			const ChannelId = CallbackFirstOf(Payload, 0, [
				"channelId",

				"channel",

				"id",
			]);

			if (typeof ChannelId !== "string" || ChannelId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingChannelId:$onDidReceiveData`,
				);
			}

			const Data = CallbackArgumentOf(Payload, 1, "data");

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$onDidReceiveData(ChannelId, Data);
		},

		Shape: "ExtHostDataChannels",
	};
};
