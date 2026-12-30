/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port/Function/RunPort.ts: runs the Ready/Initialized/RPC handshake over a port.
 *
 * @module Bootstrap/Cocoon/Port/Function/RunPort
 */

import CreateHandshake from "../../../../../Protocol/Handshake/Function/CreateHandshake.js";

import type Handshake from "../../../../../Protocol/Handshake/Interface/Handshake.js";

import DefaultHandshakeTimeoutMs from "../../../../../Protocol/Handshake/Value/DefaultHandshakeTimeoutMs.js";

import ResetRelayState from "../../../../../Protocol/Relay/Function/Queue/ResetRelayState.js";

import ResetReplyRouting from "../../../../../Protocol/Reply/Function/ResetReplyRouting.js";

import RouteExtHostFrame from "../../../../../Protocol/Reply/Function/RouteExtHostFrame.js";

import SetRendererRelayAvailable from "../../../../../Protocol/Reply/Function/SetRendererRelayAvailable.js";

import ShouldSuppressCocoonReply from "../../../../../Protocol/Reply/Function/ShouldSuppressCocoonReply.js";

import type PortRunOptions from "../Interface/PortRunOptions.js";

/** Runs the Ready/Initialized/RPC handshake over `Port`. */
export default async (Options: PortRunOptions): Promise<() => void> => {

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

		try {
			ResetReplyRouting();
		} catch (Error) {
			console.error("[cocoon] reply routing reset failed:", Error);
		}

		try {
			SetRendererRelayAvailable(false);
		} catch (Error) {
			console.error(
				"[cocoon] reply routing availability reset failed:",

				Error,
			);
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

							onMessage: (Listener: (Message: any) => void) =>
								OnMessage((Message: any) =>
									RouteExtHostFrame(Message, Listener),
								),

							send: (Value: any) => {
								if (Closed) return;

								if (ShouldSuppressCocoonReply(Value)) return;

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
};
