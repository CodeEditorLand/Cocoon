/**
 * # Cocoon/Source/Protocol/Reply/Function/AwaitRendererReply.ts: waits for the stock renderer's reply to one ext-host request.
 *
 * @module Protocol/Reply/Function/AwaitRendererReply
 *
 * ## Contract
 *
 * - Registers one pending entry keyed by the ext-host request ID and the
 *   current session generation.
 * - Settles once: from the renderer's decoded reply envelope, from the injected
 *   clock timeout (`common.transport.timeout`), from cancellation
 *   (`common.transport.cancelled`, error name `Canceled`), or from a session
 *   generation change (`common.transport.unavailable`).
 * - A late renderer reply after timeout/cancellation is dropped as a duplicate
 *   because the request ID stays in `Owned`.
 */

import {
	ScheduleTimeout,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

import type { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import CreateReplyError from "./CreateReplyError.js";

import type { ExtHostRequestContext } from "../Interface/ExtHostRequestContext.js";

import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";

import type { ReplyEnvelope } from "../Interface/ReplyEnvelope.js";

import type { ReplyRoute } from "../Interface/ReplyRoute.js";

import ReplyState from "../Value/ReplyState.js";

interface CancellationTokenLike {
	readonly isCancellationRequested?: boolean;

	readonly onCancellationRequested?: (
		Listener: () => void,
	) => { readonly dispose?: () => void };
}

/** Awaits the renderer's reply for one request and returns its typed result. */
export default (
	Context: ExtHostRequestContext,

	Surface: string,

	Method: string,

	Route: ReplyRoute,

	Arguments: readonly unknown[],
): Promise<unknown> => {
	const Generation = Context.Generation;

	return new Promise<unknown>((Resolve, Reject) => {
		let Settled = false;

		let Timer: Timer | undefined;

		let Unsubscribe: (() => void) | undefined;

		let Entry!: PendingRendererReply;

		const Cleanup = (): void => {
			Timer?.Cancel();

			Timer = undefined;

			try {
				Unsubscribe?.();
			} catch {
				/* swallow-policy: justified best-effort cancellation subscription cleanup */
			}

			Unsubscribe = undefined;

			if (ReplyState.Pending.get(Context.RequestID) === Entry) {
				ReplyState.Pending.delete(Context.RequestID);
			}
		};

		const SettleResult = (Value: unknown): void => {
			if (Settled) return;

			Settled = true;

			Cleanup();

			Resolve(Value);
		};

		const SettleFailure = (Failure: unknown): void => {
			if (Settled) return;

			Settled = true;

			Cleanup();

			Reject(Failure);
		};

		Entry = {
			Cancel: (Failure: unknown) => SettleFailure(Failure),

			Generation,

			Method,

			RequestID: Context.RequestID,

			Route,

			Settle: (Envelope: ReplyEnvelope) => {
				if (Envelope.Kind === "Result") {
					SettleResult(Envelope.Value);

					return;
				}

				const Error = Envelope.Error;

				SettleFailure(
					CreateReplyError(
						(Error?.code as ErrorCode | undefined) ??
							"common.rpc.handler-failed",

						Error?.message ??
							`Cocoon:ReplyRouting:RendererError:${Surface}/${Method}`,

						{
							Method,

							RequestID: String(Context.RequestID),

							Surface,

							...(Error?.details ?? {}),
						},
					),
				);
			},

			Surface,

			Wire: Route.Method ?? Method,
		};

		const Existing = ReplyState.Pending.get(Context.RequestID);

		if (Existing) {
			Existing.Cancel(
				CreateReplyError(
					"common.transport.unavailable",

					`Cocoon:ReplyRouting:ReplacedRequest:${Surface}/${Method}`,

					{
						Method,

						RequestID: String(Context.RequestID),

						Surface,
					},

					"Unavailable",
				),
			);
		}

		ReplyState.Pending.set(Context.RequestID, Entry);

		const TimeoutMs = ReplyState.TimeoutMs;

		Timer = ScheduleTimeout(
			ReplyState.Clock,

			() => {
				SettleFailure(
					CreateReplyError(
						"common.transport.timeout",

						`Cocoon:ReplyRouting:Timeout:${Surface}/${Method}:${TimeoutMs}ms`,

						{
							Method,

							RequestID: String(Context.RequestID),

							Surface,

							TimeoutMs: String(TimeoutMs),
						},

						"Timeout",
					),
				);
			},

			TimeoutMs,
		);

		if (!Timer.IsActive()) {
			SettleFailure(
				CreateReplyError(
					"common.transport.unavailable",

					`Cocoon:ReplyRouting:ClockCannotScheduleTimeout:${Surface}/${Method}`,

					{
						Method,

						RequestID: String(Context.RequestID),

						Surface,
					},

					"Unavailable",
				),
			);

			return;
		}

		const Token = Arguments[Arguments.length - 1] as
			| CancellationTokenLike
			| undefined;

		if (Token && typeof Token.onCancellationRequested === "function") {
			const Cancel = (): void => {
				SettleFailure(
					CreateReplyError(
						"common.transport.cancelled",

						`Cocoon:ReplyRouting:Cancelled:${Surface}/${Method}`,

						{
							Method,

							RequestID: String(Context.RequestID),

							Surface,
						},

						"Canceled",
					),
				);
			};

			if (Token.isCancellationRequested === true) {
				Cancel();

				return;
			}

			const Subscription = Token.onCancellationRequested(Cancel);

			Unsubscribe = () => {
				Subscription?.dispose?.();
			};
		}
	});
};
