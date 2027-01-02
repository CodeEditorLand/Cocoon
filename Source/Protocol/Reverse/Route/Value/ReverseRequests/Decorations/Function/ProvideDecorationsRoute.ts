/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Decorations/Function/ProvideDecorationsRoute.ts: ProvideDecorationsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Decorations/Function/ProvideDecorationsRoute
 */

import { DecorationProviderEntries } from "../../../../../../Relay.js";
import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import DecorationRequestsOf from "../../../../../Configuration/Delta/Function/DecorationRequestsOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `decorations.provide` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideDecorations",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handles, Requests } = DecorationRequestsOf(Payload);

			if (Requests.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingURI:decorations.provide",
				);
			}

			const Decorations = ProxyOf(State, "ExtHostDecorations");

			let Candidates =
				Handles.length > 0
					? Handles
					: DecorationProviderEntries().map((Entry) => Entry.Handle);

			if (Candidates.length === 0) {
				Candidates = Array.from(
					{ length: 16 },

					(_Value, Index) => Index,
				);
			}

			const Merged: Record<string, unknown> = {};

			let Succeeded = 0;

			let FirstFailure: unknown;

			await Promise.all(
				Candidates.map(async (Handle) => {
					try {
						const Part = await Decorations.$provideDecorations(
							Handle,

							Requests,

							CancellationTokenStub,
						);

						if (Part && typeof Part === "object") {
							Object.assign(Merged, Part);
						}

						Succeeded += 1;
					} catch (Failure: unknown) {
						/* skip a provider that unregistered or failed */
						if (FirstFailure === undefined) {
							FirstFailure = Failure;
						}
					}
				}),
			);

			if (Succeeded === 0 && FirstFailure !== undefined) {
				throw new gRPCError(
					gRPCStatus.Internal,

					`Cocoon:Reverse:DecorationsFailed:decorations.provide:${
						FirstFailure instanceof Error
							? FirstFailure.message
							: String(FirstFailure)
					}`,
				);
			}

			return Merged;
		},

		Shape: "ExtHostDecorations",
	};
};
