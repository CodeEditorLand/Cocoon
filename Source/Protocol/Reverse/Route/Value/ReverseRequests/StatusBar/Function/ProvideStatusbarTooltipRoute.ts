/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/StatusBar/Function/ProvideStatusbarTooltipRoute.ts: ProvideStatusbarTooltipRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/StatusBar/Function/ProvideStatusbarTooltipRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `ExtHostStatusBar$ProvideStatusbarTooltip` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideTooltip",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.entryId ?? Payload?.id ?? Payload);

			const EntryID =
				typeof Raw === "string"
					? Raw
					: typeof Raw === "number" && Number.isFinite(Raw)
						? String(Raw)
						: "";

			if (EntryID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingEntryID:${"ExtHostStatusBar$ProvideStatusbarTooltip"}`,
				);
			}

			return ProxyOf(State, "ExtHostStatusBar").$provideTooltip(
				EntryID,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostStatusBar",
	};
};
