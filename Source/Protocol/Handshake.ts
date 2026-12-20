/**
 * # Cocoon/Source/Protocol/Handshake.ts: ext-host handshake state machine.
 *
 * @module Protocol/Handshake
 *
 * ## Contract
 *
 * - `Phase`: `"wait-ready"` -> `"wait-initialized"` -> `"rpc"` (one-way).
 * - `CreateHandshake(Hooks) -> Handshake`: `OnMessage(Message)` advances only on
 *   the matching message for the current phase:
 *   - `wait-ready` + `Hooks.IsReady(Message)` -> `wait-initialized` and
 *     `Hooks.SendInitData()` once;
 *   - `wait-initialized` + `Hooks.IsInitialized(Message)` -> `rpc` and
 *     `Hooks.StartRpc()` once;
 *   - any other message, including out-of-order or duplicate signals, is
 *     ignored.
 * - `MUST` call `SendInitData` and `StartRpc` at most once per handshake; once
 *   in `rpc`, no hook is called again.
 * - `Phase() -> Phase`: current phase for diagnostics/tests.
 *
 * ## Limits
 *
 * - Does not decode `MessageType` itself; the caller supplies `IsReady` and
 *   `IsInitialized` from the Rest output `extensionHostProtocol.js`.
 * - Does not enforce a timeout or reject a stalled handshake.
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
	StartRpc(): void;
}

/** Handshake state machine. */
export interface Handshake {
	/** Current phase. */
	Phase(): Phase;

	/** Feeds one protocol message into the state machine. */
	OnMessage(Message: unknown): void;
}

/** Creates a handshake state machine over the supplied hooks. */
export function CreateHandshake(Hooks: HandshakeHooks): Handshake {
	let Phase: Phase = "wait-ready";

	return {
		Phase: () => Phase,

		OnMessage(Message: unknown): void {
			if (Phase === "wait-ready" && Hooks.IsReady(Message)) {
				Phase = "wait-initialized";

				Hooks.SendInitData();

				return;
			}

			if (
				Phase === "wait-initialized" &&
				Hooks.IsInitialized(Message)
			) {
				Phase = "rpc";

				Hooks.StartRpc();
			}
		},
	};
}
