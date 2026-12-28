/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Lifecycle/Function/TerminateExtensionHost.ts: TerminateExtensionHost.
 *
 * @module Protocol/Reverse/Workspace/Lifecycle/Function/TerminateExtensionHost
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { SendExtensionHostTerminate } from "../../../../ReverseDefaults.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

/** Sends the vanilla ext-host terminate frame for a lifecycle notification. */

export default async (
	State: ReverseState,

	Method: string,
): Promise<void> => {

	if (!(await SendExtensionHostTerminate(State.RPC))) {
		throw new gRPCError(
			gRPCStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	return undefined;
};
