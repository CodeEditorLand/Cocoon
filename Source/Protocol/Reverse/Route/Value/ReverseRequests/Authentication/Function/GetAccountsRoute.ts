/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Authentication/Function/GetAccountsRoute.ts: GetAccountsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Authentication/Function/GetAccountsRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostAuthentication$getAccounts` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const ProviderID = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.providerId ?? Payload?.provider ?? Payload);

			if (typeof ProviderID !== "string" || ProviderID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderID:${"ExtHostAuthentication$getAccounts"}`,
				);
			}

			const Sessions = await ProxyOf(
				State,

				"ExtHostAuthentication",
			).$getSessions(
				ProviderID,

				[],

				{},
			);

			const Accounts = new Map<string, any>();

			for (const Session of Array.isArray(Sessions) ? Sessions : []) {
				const Account = Session?.account;

				if (
					Account &&
					typeof Account === "object" &&
					typeof Account.id === "string" &&
					Account.id.length > 0 &&
					!Accounts.has(Account.id)
				) {
					Accounts.set(Account.id, { ...Account });
				}
			}

			return [...Accounts.values()];
		},

		Shape: "ExtHostAuthentication",
	};
};
