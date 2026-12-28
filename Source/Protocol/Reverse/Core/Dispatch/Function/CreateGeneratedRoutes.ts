/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes.ts: CreateGeneratedRoutes.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes
 */

import { ReverseAdapters } from "../../../../Generated/ReverseAdapters.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CancellationTokenStub from "../../Value/CancellationTokenStub.js";

import CallRoute from "./CallRoute.js";

/**
 * Builds pass-through routes from the generated typed adapter rows. Arguments
 * are decoded by the Rest protocol parameter names: positional payload arrays
 * bind by index, named payload objects bind by parameter name, and a
 * cancellation-token parameter always receives the shared token stub. The
 * provider-specific handlers stay hand-authored and are not listed in `Keys`.
 */

const TokenNames = new Set(["token", "cancellationToken", "cancellation"]);

export default (
	Kind: "Notification" | "Request",

	Keys: readonly string[],
): Record<string, ReverseRoute> => {
	const Wanted = new Set(Keys);

	const Routes: Record<string, ReverseRoute> = {};

	for (const Row of ReverseAdapters) {
		if (Row.Kind !== Kind || !Wanted.has(Row.Key)) continue;

		const Parameters = Row.Parameters;

		Routes[Row.Key] = CallRoute(
			Row.Kind,

			Row.Shape,

			Row.Proxy,

			(Payload: any) => {
				return Parameters.map((Name, Index) => {
					if (TokenNames.has(Name)) return CancellationTokenStub;

					if (Array.isArray(Payload)) return Payload[Index];

					if (
						Payload &&
						typeof Payload === "object" &&
						Name in Payload
					) {
						return Payload[Name];
					}

					return undefined;
				});
			},
		);
	}

	return Routes;
};
