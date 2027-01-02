/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/URIHandler/Function/URIHandleRoute.ts: URIHandleRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/URIHandler/Function/URIHandleRoute
 */

import { NormalizeURI } from "../../../../../../InitData.js";
import { URIHandlerEntries } from "../../../../../../Relay.js";
import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `uri.handle` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$handleExternalUri",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "uri.handle";

			const URI = NormalizeURI(
				typeof Payload === "string"
					? Payload
					: (Payload?.uri ??
							Payload?.uriComponents ??
							Payload?.resource),
			);

			if (
				!URI ||
				typeof URI !== "object" ||
				typeof URI.scheme !== "string" ||
				typeof URI.path !== "string"
			) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingURI:${Method}`,
				);
			}

			let Handle: number | undefined;

			const RawHandle =
				typeof Payload === "object" ? Payload?.handle : undefined;

			if (typeof RawHandle === "number" && Number.isFinite(RawHandle)) {
				Handle = RawHandle;
			} else if (
				typeof RawHandle === "string" &&
				/^\d+$/.test(RawHandle)
			) {
				Handle = Number(RawHandle);
			}

			if (Handle === undefined) {
				const RawExtension =
					(typeof Payload === "object"
						? (Payload?.extensionId ??
							Payload?.extension ??
							Payload?.authority)
						: undefined) ??
					URI.authority ??
					"";

				const ExtensionID = String(
					RawExtension?.value ?? RawExtension?.Value ?? RawExtension,
				).toLowerCase();

				const Match = URIHandlerEntries().find(
					(Entry) => Entry.ExtensionID.toLowerCase() === ExtensionID,
				);

				if (!Match) {
					throw new gRPCError(
						gRPCStatus.InvalidArgument,

						`Cocoon:Reverse:MissingHandle:${Method}`,
					);
				}

				Handle = Match.Handle;
			}

			return ProxyOf(State, "ExtHostUrls").$handleExternalUri(
				Handle,

				URI,
			);
		},

		Shape: "ExtHostUrls",
	};
};
