/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port.ts: message-port protocol handshake.
 *
 * @module Bootstrap/Cocoon/Port
 *
 * ## Contract
 *
 * - `MessagePortLike`: `{ onMessage(Next), Send(Bytes), Close?() }` - one
 *   message-oriented byte transport (worker_threads MessagePort, stdio framed
 *   child pipes).
 * - `RunPort({ Out, InitData, Load, Port, Start }) -> Promise<() => void>`:
 *   runs the vanilla extension-host handshake over `Port` using the shared
 *   `Protocol/Handshake` `CreateHandshake` state machine:
 *   1. `SendInitData` sends `InitData` as JSON (`VSBuffer.fromString` bytes)
 *      when `MessageType.Ready` arrives;
 *   2. `StartRpc` creates `RPCProtocol` over a `MessagePassing` whose `send`
 *      writes `Message.buffer` through `Port` and whose `onMessage` receives
 *      wrapped `VSBuffer`s, then calls `Start(RPC, MainContext, ExtHostContext)`;
 *   3. once `Handshake.Phase() === "rpc"`, subsequent messages forward to the
 *      RPC listeners.
 *   Returns a cleanup function closing `Port`.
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
 */

import { CreateHandshake } from "../../../Protocol/Handshake.js";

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
}

/** Options for running the extension-host protocol over one port. */
export interface PortRunOptions {
	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Port: MessagePortLike;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;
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

	const Close = (): void => {
		if (Closed) return;

		Closed = true;

		Options.Port.Close?.();
	};

	const Handshake = CreateHandshake({
		IsInitialized: (Message) =>
			isMessageOfType(Message, MessageType.Initialized),

		IsReady: (Message) => isMessageOfType(Message, MessageType.Ready),

		SendInitData: () => {
			if (!Closed) {
				Options.Port.Send(
					VSBuffer.fromString(JSON.stringify(Options.InitData))
						.buffer,
				);
			}
		},

		StartRpc: () => {
			const MessagePassing = {
				drain: () => undefined,

				onMessage: OnMessage,

				send: (Value: any) => {
					if (!Closed) Options.Port.Send(Value.buffer);
				},
			};

			const RPC = new RPCProtocol(MessagePassing, null);

			Options.Start(RPC, MainContext, ExtHostContext);
		},
	});

	Options.Port.onMessage((Bytes) => {
		if (Closed) return;

		const Message = VSBuffer.wrap(Bytes);

		if (Handshake.Phase() !== "rpc") {
			Handshake.OnMessage(Message);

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

	return Close;
}
