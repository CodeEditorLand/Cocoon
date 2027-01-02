/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Commands/Function/ExecuteContributedCommandRoute.ts: ExecuteContributedCommandRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Commands/Function/ExecuteContributedCommandRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostCommands$ExecuteContributedCommand` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$executeContributedCommand",

		Run: async (Payload: any, State: ReverseState) => {
			let IDRaw: any;

			let ArgsRaw: any;

			if (Array.isArray(Payload)) {
				IDRaw = Payload[0];

				ArgsRaw = Payload.length > 1 ? Payload[1] : undefined;
			} else if (Payload && typeof Payload === "object") {
				IDRaw = Payload.id ?? Payload.commandId ?? Payload.command;

				ArgsRaw = Payload.arguments ?? Payload.args;
			}

			if (typeof IDRaw !== "string" || IDRaw.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingCommandID:${"ExtHostCommands$ExecuteContributedCommand"}`,
				);
			}

			let Args: any[];

			if (ArgsRaw === undefined || ArgsRaw === null) {
				Args = [];
			} else if (Array.isArray(ArgsRaw)) {
				Args = ArgsRaw;
			} else {
				Args = [ArgsRaw];
			}

			return ProxyOf(State, "ExtHostCommands").$executeContributedCommand(
				IDRaw,
				...Args,
			);
		},

		Shape: "ExtHostCommands",
	};
};
