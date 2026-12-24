/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/DispatchNotification.ts: DispatchNotification.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/DispatchNotification
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ParseParameters from "./ParseParameters.js";

import WrapFailure from "./WrapFailure.js";

/** Dispatches one notification; resolves after the ext-host proxy call. */

export default (async (
	State: ReverseState,

	Method: string,

	Parameters: string,): Promise<void> => {
	const Route = ReverseNotifications[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.Unimplemented,

			`Cocoon:Reverse:UnmappedNotification:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	try {
		await Route.Run(Payload, State);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
});
