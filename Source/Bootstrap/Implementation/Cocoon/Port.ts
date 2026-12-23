/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port.ts: message-port protocol handshake.
 *
 * @module Bootstrap/Cocoon/Port
 *
 * ## Contract
 *
 * - `MessagePortLike`: `{ onMessage(Next), Send(Bytes), Close?(), onClose?() }` - one
 *   message-oriented byte transport (worker_threads MessagePort, stdio framed
 *   child pipes). `onClose?` reports transport loss (worker exit/error, child
 *   exit/spawn error) so `RunPort` can close the host promptly.
 * - `RunPort({ Out, InitData, Load, Port, Start, TimeoutMs? }) -> Promise<() => void>`:
 *   runs the vanilla extension-host handshake over `Port` using the shared
 *   `Protocol/Handshake` `CreateHandshake` state machine:
 *   1. `SendInitData` sends `InitData` as JSON (`VSBuffer.fromString` bytes)
 *      when `MessageType.Ready` arrives;
 *   2. `StartRPC` creates `RPCProtocol` over a `MessagePassing` whose `send`
 *      writes `Message.buffer` through `Port` and whose `onMessage` receives
 *      wrapped `VSBuffer`s, then calls `Start(RPC, MainContext, ExtHostContext)`;
 *   3. once `Handshake.Phase() === "rpc"`, subsequent messages forward to the
 *      RPC listeners.
 *   A stalled handshake is closed after `TimeoutMs` (default
 *   `DefaultHandshakeTimeoutMs`, `0` disables) with
 *   `[cocoon] Cocoon:Handshake:Timeout:<ms>ms`; send/handshake/listener
 *   failures are logged and close the port instead of escaping the callback.
 *   Returns an idempotent cleanup function disposing the handshake timer and
 *   closing `Port`. Closing the port also clears the process-wide ext-host
 *   capture in `Protocol/Relay` (`ResetRelayState`), so a closed or lost
 *   session releases provider registrations, queued events and pending
 *   quick-input promises instead of leaking them into the next session.
 * - `ProtocolEnvironment`: the VS Code MessagePort environment keys
 *   (`VSCODE_WILL_SEND_MESSAGE_PORT=1`) interpolated into the Worker/Stdio
 *   bootstrap sources so the flag is declared once.
 * - `MUST` use the Rest output modules (`VSBuffer`, `RPCProtocol`,
 *   `MainContext`, `ExtHostContext`, `extensionHostProtocol`) via `Load`; no
 *   protocol constants are authored here.
 *
 * ## Limits
 *
 * - One handshake per port; no reconnection or drain back-pressure
 *   (`drain` resolves immediately).
 * - Does not spawn the host; `Worker.ts` (worker_threads) and `Stdio.ts`
 *   (child_process stdio framing) own process creation.
 * - Resets `Protocol/Relay` state on port close, but does not wait for the
 *   ext host to finish deactivation: `Close` is synchronous and the reset
 *   only settles Relay's pending promises locally.
 * - The browser `vs/workbench/api/worker/extensionHostWorker.js` DOM variant
 *   is not a `MessagePortLike` host: it expects DOM `Worker` globals (`self`,
 *   `postMessage`) and the browser ESM bootstrap, while this module runs in
 *   Cocoon's Node hosting path (`worker_threads` MessagePort in `Worker.ts`
 *   or child stdio pipes in `Stdio.ts`). `RunPort` therefore runs only over
 *   those Node transports; wiring the browser DOM worker would need a
 *   separate browser-side hosting entry and a DOM MessagePort adapter, so it
 *   stays an explicit limit here.
 */

import {
	CreateHandshake,
	DefaultHandshakeTimeoutMs,
	type Handshake,
} from "../../../Protocol/Handshake.js";

import { ResetRelayState } from "../../../Protocol/Relay.js";

/** VS Code MessagePort environment keys shared by the Worker/Stdio sources. */
export const ProtocolEnvironment = {

	Enabled: "1",

	WillSendMessagePort: "VSCODE_WILL_SEND_MESSAGE_PORT",
} as const;

/** Message-oriented byte transport used by the worker and stdio hosts. */
export interface MessagePortLike {

	onMessage(Next: (Bytes: Uint8Array) => void): void;

	Send(Bytes: Uint8Array): void;

	Close?(): void;

	/** Subscribes to transport loss; called at most once by the transport. */
	onClose?(Next: () => void): void;
}

/** Options for running the extension-host protocol over one port. */
export interface PortRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Port: MessagePortLike;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}

/** Runs the Ready/Initialized/RPC handshake over `Port`. */
export async function RunPort(Options: PortRunOptions): Promise<() => void> {

	const { VSBuffer } = await Options.Load(
		Options.Out,

		"vs/base/common/buffer.js",
	);

	const { RPCProtocol } = await Options.Load(
		Options.Out,

		"vs/workbench/services/extensions/common/rpcProtocol.js",
	);

	const { MainContext, ExtHostContext } = await Options.Load(
		Options.Out,

		"vs/workbench/api/common/extHost.protocol.js",
	);

	const { MessageType, isMessageOfType } = await Options.Load(
		Options.Out,

		"vs/workbench/services/extensions/common/extensionHostProtocol.js",
	);

	const Listeners = new Set<(Message: any) => void>();

	const OnMessage = (Listener: (Message: any) => void) => {
		Listeners.add(Listener);

		return {
			dispose: () => {
				Listeners.delete(Listener);
			},
		};
	};

	let Closed = false;

	let HandshakeState: Handshake | undefined;

	const Close = (): void => {
		if (Closed) return;

		Closed = true;

		try {
			HandshakeState?.Dispose();
		} catch {}

		Listeners.clear();

		try {
			Options.Port.Close?.();
		} catch (Error) {
			console.error("[cocoon] port close failed:", Error);
		}

		try {
			ResetRelayState();
		} catch (Error) {
			console.error("[cocoon] relay reset failed:", Error);
		}
	};

	const TimeoutMs = Options.TimeoutMs ?? DefaultHandshakeTimeoutMs;

	HandshakeState = CreateHandshake(
		{
			IsInitialized: (Message) =>
				isMessageOfType(Message, MessageType.Initialized),

			IsReady: (Message) => isMessageOfType(Message, MessageType.Ready),

			SendInitData: () => {
				if (Closed) return;

				try {
					Options.Port.Send(
						VSBuffer.fromString(JSON.stringify(Options.InitData))
							.buffer,
					);
				} catch (Error) {
					console.error("[cocoon] failed to send init data:", Error);

					Close();
				}
			},

			StartRPC: () => {
				if (Closed) return;

				try {
					const RPC = new RPCProtocol(
						{
							drain: () => undefined,

							onMessage: OnMessage,

							send: (Value: any) => {
								if (Closed) return;

								try {
									Options.Port.Send(Value.buffer);
								} catch (Error) {
									console.error(
										"[cocoon] RPC send failed:",

										Error,
									);

									Close();
								}
							},
						},

						null,
					);

					Options.Start(RPC, MainContext, ExtHostContext);
				} catch (Error) {
					console.error("[cocoon] failed to start RPC:", Error);

					Close();
				}
			},
		},

		{
			OnTimeout: () => {
				console.error(
					`[cocoon] Cocoon:Handshake:Timeout:${TimeoutMs}ms`,
				);

				Close();
			},

			TimeoutMs,
		},
	);

	Options.Port.onMessage((Bytes) => {
		if (Closed) return;

		let Message: any;

		try {
			Message = VSBuffer.wrap(Bytes);
		} catch (Error) {
			console.error("[cocoon] failed to wrap transport message:", Error);

			Close();

			return;
		}

		if (HandshakeState?.Phase() !== "rpc") {
			try {
				HandshakeState?.OnMessage(Message);
			} catch (Error) {
				console.error("[cocoon] handshake failed:", Error);

				Close();
			}

			return;
		}

		for (const Listener of Listeners) {
			try {
				Listener(Message);
			} catch (Error) {
				console.error("[cocoon] RPC listener failed:", Error);
			}
		}
	});

	Options.Port.onClose?.(() => {
		if (Closed) return;

		console.error("[cocoon] extension-host transport closed");

		Close();
	});

	return Close;
}
