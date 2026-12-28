/**
 * # Cocoon/Source/Protocol/Handshake/Function/CreateHandshake.ts: creates the handshake state machine.
 *
 * @module Protocol/Handshake/Function/CreateHandshake
 */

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

	let Timer: ReturnType<typeof setTimeout> | undefined;

	const Clear = (): void => {
		if (Timer !== undefined) {
			clearTimeout(Timer);

			Timer = undefined;
		}
	};

	const TimeoutMs = Options.TimeoutMs ?? 0;

	if (TimeoutMs > 0) {
		Timer = setTimeout(() => {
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
		}, TimeoutMs);

		Timer.unref?.();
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
