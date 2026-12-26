/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/DispatchRequest.ts: DispatchRequest.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/DispatchRequest
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseCancellationToken from "../../../Contract/Interface/ReverseCancellationToken.js";

import type ReverseRegistry from "../../../Contract/Interface/ReverseRegistry.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseRegistryValue from "../../Registry/Value/ReverseRegistry.js";

import RequestCancellation from "../../State/RequestCancellation.js";

import ParseParameters from "./ParseParameters.js";

import WrapFailure from "./WrapFailure.js";

/**
 * Dispatches one request; returns the JSON text for `GenericResponse.Result`.
 * The route comes from the registry derived from the generated manifest, while
 * the hand table supplies the handler implementation.
 */

export default async (
	State: ReverseState,

	Method: string,

	Parameters: string,

	Token?: ReverseCancellationToken,

	Registry: ReverseRegistry = ReverseRegistryValue,
): Promise<string> => {

	const Route = Registry.Requests[Method];

	if (!Route) {
		throw new gRPCError(
			gRPCStatus.NotFound,

			`Cocoon:Reverse:UnmappedRequest:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	const Run = () => Route.Run(Payload, State);

	try {
		return JSON.stringify(
			(Token ? await RequestCancellation.run(Token, Run) : await Run()) ??
				null,
		);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
};
