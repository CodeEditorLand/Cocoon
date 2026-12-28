/**
 * # Cocoon/Source/Protocol/Server/Function/Request/RunCancellableRequest.ts: runs one request handler with a per-request cancellation token.
 *
 * @module Protocol/Server/Function/Request/RunCancellableRequest
 */

import {
	gRPCError,
	gRPCStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

import type MountainRequestCancellationToken from "../../Interface/MountainRequestCancellationToken.js";

import State from "../../Value/State.js";

/**
 * Runs one request handler with a per-request cancellation token and races it
 * against `CancelOperation` for its identifier. Cancellation marks the token
 * cancelled (notifying listeners such as the vanilla `RPCProtocol`, which
 * sends an RPC cancel message to the ext host) and rejects the gRPC wait with
 * `gRPCStatus.Canceled`; the handler promise keeps running but its eventual
 * settlement is consumed by the race.
 */
export default <T>(
	RequestIdentifier: number,

	Start: (Token: MountainRequestCancellationToken) => Promise<T>,
): Promise<T> => {

	let IsCancelled = false;

	const Listeners = new Set<() => void>();

	const Token: MountainRequestCancellationToken = {
		get isCancellationRequested(): boolean {
			return IsCancelled;
		},

		onCancellationRequested(Listener: () => void): { dispose(): void } {
			if (IsCancelled) {
				Listener();

				return { dispose: () => {} };
			}

			Listeners.add(Listener);

			return {
				dispose: () => {
					Listeners.delete(Listener);
				},
			};
		},
	};

	let Cancel: ((Reason: string) => void) | undefined;

	const Cancelled = new Promise<never>((_Resolve, Reject) => {
		Cancel = (Reason: string) => {
			IsCancelled = true;

			for (const Listener of [...Listeners]) {
				try {
					Listener();
				} catch {
					/* swallow-policy: justified idempotent cancellation listener teardown */
				}
			}

			Listeners.clear();

			Reject(new gRPCError(gRPCStatus.Canceled, Reason));
		};
	});

	if (Cancel) State.PendingRequests.set(RequestIdentifier, Cancel);

	let Task: Promise<T>;

	try {
		Task = Start(Token);
	} catch (Failure: unknown) {
		Task = Promise.reject(Failure);
	}

	return Promise.race([Task, Cancelled]).finally(() => {
		if (State.PendingRequests.get(RequestIdentifier) === Cancel) {
			State.PendingRequests.delete(RequestIdentifier);
		}
	});
};
