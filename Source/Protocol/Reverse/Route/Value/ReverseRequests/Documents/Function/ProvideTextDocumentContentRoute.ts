/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Documents/Function/ProvideTextDocumentContentRoute.ts: ProvideTextDocumentContentRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Documents/Function/ProvideTextDocumentContentRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import HandleOf from "../../../../../Core/Identity/Function/HandleOf.js";
import RequiredURIOf from "../../../../../Documents/Function/RequiredURIOf.js";

/** Builds the `$provideTextDocumentContent` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideTextDocumentContent";

			let HandleRaw: any;

			let URIRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					URIRaw = Payload[1];
				} else {
					URIRaw = Payload[0];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.handle ?? Payload.providerHandle;

				URIRaw =
					Payload.uri ?? Payload.uriComponents ?? Payload.resource;
			}

			if (HandleRaw === undefined || HandleRaw === null) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandle:${Method}`,
				);
			}

			const Handle = HandleOf({ handle: HandleRaw }, Method);

			const URI = RequiredURIOf(URIRaw, Method);

			return ProxyOf(
				State,

				"ExtHostDocumentContentProviders",
			).$provideTextDocumentContent(Handle, URI);
		},

		Shape: "ExtHostDocumentContentProviders",
	};
};
