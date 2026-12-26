/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/DispatchNotification.ts: DispatchNotification.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/DispatchNotification
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseRegistry from "../../../Contract/Interface/ReverseRegistry.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseRegistryValue from "../../Registry/Value/ReverseRegistry.js";

import ParseParameters from "./ParseParameters.js";

import WrapFailure from "./WrapFailure.js";

/**
 * Dispatches one notification; resolves after the ext-host proxy call. The
 * route comes from the registry derived from the generated manifest, while the
 * hand table supplies the handler implementation.
 */

export default async (
	State: ReverseState,

	Method: string,

	Parameters: string,

	Registry: ReverseRegistry = ReverseRegistryValue,
): Promise<void> => {

	const Route = Registry.Notifications[Method];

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
