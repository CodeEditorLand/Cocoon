/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Lifecycle/Function/TerminateExtensionHost.ts: TerminateExtensionHost.
 *
 * @module Protocol/Reverse/Workspace/Lifecycle/Function/TerminateExtensionHost
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { SendExtensionHostTerminate } from "../../../../ReverseDefaults.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

/** Sends the vanilla ext-host terminate frame for a lifecycle notification. */

export default (async (
	State: ReverseState,

	Method: string,): Promise<void> => {
	const Sent = await SendExtensionHostTerminate(State.RPC);

	if (!Sent) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	return undefined;
});
