/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Authentication/Function/OnDidChangeAuthenticationSessionsRoute.ts: OnDidChangeAuthenticationSessionsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Authentication/Function/OnDidChangeAuthenticationSessionsRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$onDidChangeAuthenticationSessions` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidChangeAuthenticationSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Record =
				Payload && typeof Payload === "object" ? Payload : {};

			const RawID = Record.providerId ?? Record.id ?? Record.provider?.id;

			if (typeof RawID !== "string" || RawID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingProviderID:$onDidChangeAuthenticationSessions",
				);
			}

			const Label =
				typeof Record.label === "string"
					? Record.label
					: typeof Record.provider?.label === "string"
						? Record.provider.label
						: RawID;

			const Filter = Array.isArray(Record.extensionIdFilter)
				? Record.extensionIdFilter.map((Each: any) => String(Each))
				: undefined;

			await ProxyOf(
				State,

				"ExtHostAuthentication",
			).$onDidChangeAuthenticationSessions(
				RawID,

				Label,

				Filter,
			);

			return undefined;
		},

		Shape: "ExtHostAuthentication",
	};
};
