/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Lifecycle/Function/RequestExtensionHostTermination.ts: RequestExtensionHostTermination.
 *
 * @module Protocol/Reverse/Workspace/Lifecycle/Function/RequestExtensionHostTermination
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { SendExtensionHostTerminate } from "../../../../ReverseDefaults.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import LifecycleSessionIDOf from "./LifecycleSessionIDOf.js";

/** Sends one terminate frame and records the lifecycle transition. */

export default async (
	State: ReverseState,

	Method: string,

	Payload: any,
): Promise<void> => {

	const {
		AbortExtensionHostTermination,

		BeginExtensionHostTermination,

		MarkExtensionHostDeactivating,
	} = await import("../../../../ReverseDefaults.js");

	// Already terminating or exited: idempotent, never a second frame.
	if (!BeginExtensionHostTermination(Method, LifecycleSessionIDOf(Payload))) {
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

		throw new gRPCError(
			gRPCStatus.Unavailable,

			`Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
		);
	}

	MarkExtensionHostDeactivating();

	return undefined;
};
