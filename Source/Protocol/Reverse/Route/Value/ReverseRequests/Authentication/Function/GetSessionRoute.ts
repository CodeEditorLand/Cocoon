/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Authentication/Function/GetSessionRoute.ts: GetSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Authentication/Function/GetSessionRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostAuthentication$getSession` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload)
				? Payload
				: [
						Payload?.providerId ?? Payload?.provider,

						Payload?.scopes,

						Payload?.options,
					];

			const ProviderID = Args[0];

			if (typeof ProviderID !== "string" || ProviderID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderID:${"ExtHostAuthentication$getSession"}`,
				);
			}

			const Scopes = Array.isArray(Args[1]) ? Args[1] : [];

			const Options =
				Args[2] &&
				typeof Args[2] === "object" &&
				!Array.isArray(Args[2])
					? { ...Args[2] }
					: {};

			const Sessions = await ProxyOf(
				State,

				"ExtHostAuthentication",
			).$getSessions(
				ProviderID,

				Scopes,

				Options,
			);

			return Array.isArray(Sessions) && Sessions.length > 0
				? Sessions[0]
				: null;
		},

		Shape: "ExtHostAuthentication",
	};
};
