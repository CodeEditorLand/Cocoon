/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/DispatchNotification.ts: DispatchNotification.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/DispatchNotification
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ParseParameters from "./ParseParameters.js";

import WrapFailure from "./WrapFailure.js";

/** Dispatches one notification; resolves after the ext-host proxy call. */

export default async (
	State: ReverseState,

	Method: string,

	Parameters: string,
): Promise<void> => {
	const Route = ReverseNotifications[Method];

	if (!Route) {
		throw new gRPCError(
			gRPCStatus.Unimplemented,

			`Cocoon:Reverse:UnmappedNotification:${Method}`,
		);
	}

	try {
		await Route.Run(ParseParameters(Parameters, Method), State);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
};
