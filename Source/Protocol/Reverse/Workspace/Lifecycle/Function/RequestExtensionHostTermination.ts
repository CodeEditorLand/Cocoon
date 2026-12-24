/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Lifecycle/Function/RequestExtensionHostTermination.ts: RequestExtensionHostTermination.
 *
 * @module Protocol/Reverse/Workspace/Lifecycle/Function/RequestExtensionHostTermination
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { SendExtensionHostTerminate } from "../../../../ReverseDefaults.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import LifecycleSessionIdOf from "./LifecycleSessionIdOf.js";

/** Sends one terminate frame and records the lifecycle transition. */

export default (async (
	State: ReverseState,

	Method: string,

	Payload: any,): Promise<void> => {
	const {
		AbortExtensionHostTermination,

		BeginExtensionHostTermination,

		MarkExtensionHostDeactivating,
	} = await import("../../../../ReverseDefaults.js");

	const SessionId = LifecycleSessionIdOf(Payload);

	// Already terminating or exited: idempotent, never a second frame.
	if (!BeginExtensionHostTermination(Method, SessionId)) {
		return;
	}

	let Sent = false;

	try {
		Sent = await SendExtensionHostTerminate(State.RPC);
	} catch (Failure) {
		AbortExtensionHostTermination();

		throw Failure;
	}

	if (!Sent) {
		AbortExtensionHostTermination();

		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	MarkExtensionHostDeactivating();

	return undefined;
});
