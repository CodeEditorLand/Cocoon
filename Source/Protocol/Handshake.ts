/**
 * # Cocoon/Source/Protocol/Handshake.ts: ext-host handshake state machine.
 *
 * @module Protocol/Handshake
 *
 * ## Contract
 *
 * - `Phase`: `"wait-ready"` -> `"wait-initialized"` -> `"rpc"` (one-way).
 * - `CreateHandshake(Hooks, Options?) -> Handshake`: `OnMessage(Message)` advances only on
 *   the matching message for the current phase:
 *   - `wait-ready` + `Hooks.IsReady(Message)` -> `wait-initialized` and
 *     `Hooks.SendInitData()` once;
 *   - `wait-initialized` + `Hooks.IsInitialized(Message)` -> `rpc` and
 *     `Hooks.StartRPC()` once;
 *   - any other message, including out-of-order or duplicate signals, is
 *     ignored.
 * - `MUST` call `SendInitData` and `StartRPC` at most once per handshake; once
 *   in `rpc`, no hook is called again.
 * - `Phase() -> Phase`: current phase for diagnostics/tests.
 * - Optional `{ TimeoutMs?, OnTimeout? }`: a positive `TimeoutMs` starts one
 *   timer when the handshake is created; it is cleared when the handshake
 *   reaches `rpc` or `Dispose()` is called, and otherwise calls `OnTimeout`
 *   once. `DefaultHandshakeTimeoutMs` (30000) is the value
 *   `Bootstrap/Cocoon/Port` uses unless the caller overrides it.
 *
 * ## Limits
 *
 * - Does not decode `MessageType` itself; the caller supplies `IsReady` and
 *   `IsInitialized` from the Rest output `extensionHostProtocol.js`.
 * - No timeout is armed unless `TimeoutMs > 0`; a timed-out handshake stays in
 *   its current phase and the caller owns rejection/transport cleanup.
 */

/** One-way handshake phase. */
export type Phase = "wait-ready" | "wait-initialized" | "rpc";

/** Callbacks the composition root supplies to the handshake. */
export interface HandshakeHooks {
	/** Whether the message is the extension host `Ready` signal. */
	IsReady(Message: unknown): boolean;

	/** Whether the message is the extension host `Initialized` signal. */
	IsInitialized(Message: unknown): boolean;

	/** Sends the synthesized init data to the extension host. */
	SendInitData(): void;

	/** Creates the RPC protocol, registers handlers and drives the ext host. */
	StartRPC(): void;
}

/** Handshake state machine. */
export interface Handshake {
	/** Current phase. */
	Phase(): Phase;

	/** Feeds one protocol message into the state machine. */
	OnMessage(Message: unknown): void;

	/** Clears any pending timeout timer. */
	Dispose(): void;
}

/** Default stalled-handshake timeout used by `Bootstrap/Cocoon/Port` (ms). */
export const DefaultHandshakeTimeoutMs = 30000;

/** Optional timeout configuration for a handshake. */
export interface HandshakeOptions {
	/** Milliseconds before a stalled handshake calls `OnTimeout`; `0` disables. */
	TimeoutMs?: number;

	/** Called once when the timeout elapses before the handshake reaches `rpc`. */
	OnTimeout?(): void;
}

/** Creates a handshake state machine over the supplied hooks. */
export function CreateHandshake(
	Hooks: HandshakeHooks,

	Options: HandshakeOptions = {},
): Handshake {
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
}
