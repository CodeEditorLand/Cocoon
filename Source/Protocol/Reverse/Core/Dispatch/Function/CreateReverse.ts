/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.ts: CreateReverse.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CreateReverse
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseCancellationToken from "../../../Contract/Interface/ReverseCancellationToken.js";

import type ReverseDispatcher from "../../../Contract/Interface/ReverseDispatcher.js";

import CreateState from "./CreateState.js";

import DispatchNotification from "./DispatchNotification.js";

import DispatchRequest from "./DispatchRequest.js";

/** Creates a bound reverse dispatcher for `RPC` and `ExtHostContext`. */

export default (
	RPC: any,

	ExtHostContext: any,
): ReverseDispatcher => {

	if (!RPC || typeof RPC.getProxy !== "function") {
		throw new gRPCError(
			gRPCStatus.Unavailable,

			"Cocoon:Reverse:Rpc:Unavailable",
		);
	}

	const State = CreateState(RPC, ExtHostContext);

	return {
		Notification: (Method: string, Parameters: string) =>
			DispatchNotification(State, Method, Parameters),

		Request: (
			Method: string,

			Parameters: string,

			Token?: ReverseCancellationToken,
		) => DispatchRequest(State, Method, Parameters, Token),
	};
};
