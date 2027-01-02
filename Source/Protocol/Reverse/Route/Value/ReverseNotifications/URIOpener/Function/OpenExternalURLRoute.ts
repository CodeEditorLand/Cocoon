/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/URIOpener/Function/OpenExternalURLRoute.ts: OpenExternalURLRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/URIOpener/Function/OpenExternalURLRoute
 */

import { NormalizeURI } from "../../../../../../InitData.js";
import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `url:openExternal` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$openUri",

		Run: async (Payload: any, State: ReverseState) => {
			const OpenerIDRaw =
				Payload?.openerId ?? Payload?.openerID ?? Payload?.id;

			const OpenerID =
				typeof OpenerIDRaw === "string"
					? OpenerIDRaw
					: OpenerIDRaw !== undefined && OpenerIDRaw !== null
						? String(OpenerIDRaw)
						: "";

			if (!OpenerID) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingOpenerID:url:openExternal",
				);
			}

			const URIRaw =
				Payload?.uri ?? Payload?.url ?? Payload?.resolvedUri;

			if (URIRaw === undefined || URIRaw === null || URIRaw === "") {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingURI:url:openExternal",
				);
			}

			const URI = NormalizeURI(URIRaw);

			await ProxyOf(State, "ExtHostUriOpeners").$openUri(
				OpenerID,

				{ resolvedUri: URI, sourceUri: URI },

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostUriOpeners",
	};
};
