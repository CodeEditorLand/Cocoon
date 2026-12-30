/**
 * # Cocoon/Source/Protocol/Handshake/Function/CreateHandshake.ts: creates the handshake state machine.
 *
 * @module Protocol/Handshake/Function/CreateHandshake
 */

import {
	ScheduleTimeout,
	SystemClock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

import type Handshake from "../Interface/Handshake.js";

import type HandshakeHooks from "../Interface/HandshakeHooks.js";

import type HandshakeOptions from "../Interface/HandshakeOptions.js";

import type Phase from "../Type/Phase.js";

/** Creates a handshake state machine over the supplied hooks. */
export default (
	Hooks: HandshakeHooks,

	Options: HandshakeOptions = {},
): Handshake => {
	let Phase: Phase = "wait-ready";

	let Timer: Timer | undefined;

	const Clear = (): void => {
		Timer?.Cancel();

		Timer = undefined;
	};

	const TimeoutMs = Options.TimeoutMs ?? 0;

	if (TimeoutMs > 0) {
		Timer = ScheduleTimeout(
			SystemClock,

			() => {
				Timer = undefined;

				if (Phase === "rpc") return;

				try {
					Options.OnTimeout?.();
				} catch (Error) {
					console.error(
						"[cocoon] handshake timeout handler failed:",

						Error,
					);
				}
			},

			TimeoutMs,
		);

		Timer.Unreference();
	}

	return {
		Dispose: Clear,

		Phase: () => Phase,

		OnMessage(Message: unknown): void {
			if (Phase === "wait-ready" && Hooks.IsReady(Message)) {
				Phase = "wait-initialized";

				Hooks.SendInitData();

				return;
			}

			if (Phase === "wait-initialized" && Hooks.IsInitialized(Message)) {
				Phase = "rpc";

				Clear();

				Hooks.StartRPC();
			}
		},
	};
};
