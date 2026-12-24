/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/DispatchRequest.ts: DispatchRequest.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/DispatchRequest
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseCancellationToken from "../../../Contract/Interface/ReverseCancellationToken.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseRequests from "../../../Route/Value/ReverseRequests.js";

import RequestCancellation from "../../State/RequestCancellation.js";

import ParseParameters from "./ParseParameters.js";

import WrapFailure from "./WrapFailure.js";

/** Dispatches one request; returns the JSON text for `GenericResponse.Result`. */

export default (async (
	State: ReverseState,

	Method: string,

	Parameters: string,

	Token?: ReverseCancellationToken,): Promise<string> => {
	const Route = ReverseRequests[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnmappedRequest:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	const Run = () => Route.Run(Payload, State);

	try {
		const Result = Token
			? await RequestCancellation.run(Token, Run)
			: await Run();

		return JSON.stringify(Result ?? null);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
});
