/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/RunBrowserWorker.ts: host adapter for the upstream browser DOM extension-host worker.
 *
 * @module Bootstrap/Cocoon/Worker/Function/RunBrowserWorker
 *
 * ## Contract
 *
 * - `RunBrowserWorker({ Out, InitData, Load, Start, TimeoutMs? }) -> Promise<() => void>`:
 *   - spawns a `worker_threads` Worker from the compiled
 *     `Worker/Entry/BrowserWorkerEntry.js` file with `workerData: { Out }`;
 *   - sends the upstream `vscode.init` message (`{ type: "vscode.init", data:
 *     new Map() }`) so the upstream `extensionHostWorker.js` `create()` factory
 *     connects to the renderer;
 *   - awaits the `MessagePort` the upstream worker posts back (its
 *     `nativePostMessage(channel.port2, [channel.port2])`), wraps it as a
 *     `MessagePortLike` (bytes in `onMessage`, `postMessage` out), and runs
 *     `RunPort` over it - the same Ready -> InitData -> Initialized ->
 *     `RPCProtocol` handshake as the Node worker and stdio paths;
 *   - posts every outgoing message as a copied plain `ArrayBuffer`
 *     (`Send`): the upstream browser worker's `channel.port1.onmessage`
 *     ignores anything that is not `data instanceof ArrayBuffer`, and a
 *     `worker_threads` `postMessage` of a `Uint8Array`/`Buffer` arrives as a
 *     `Uint8Array`, which the upstream worker rejects with `UNKNOWN data
 *     received`. `RunPort` passes `VSBuffer.buffer` (a `Uint8Array` view), so
 *     the copy must happen at this transport boundary;
 *   - returns cleanup closing the port and terminating the worker. Worker
 *     `error`/`exit` and port `close`/`messageerror` close the transport and
 *     notify `RunPort` through `onClose`; a worker that exits before posting
 *     its port rejects the wait with `Cocoon:Worker:Browser:NoPort:<code>`.
 * - No handshake or extension-host logic is duplicated: the upstream worker
 *   original runs unchanged behind `BrowserWorkerEntry`.
 *
 * ## Limits
 *
 * - No worker restart/reconnect; a worker crash closes the transport and the
 *   composition root decides whether to exit.
 * - The `vscode.init` message carries no extension-contributed message ports
 *   (`new Map()`); `IExtensionHostInitData` and extension API behaviour are
 *   owned by the upstream worker original.
 */

import { pathToFileURL } from "node:url";

import { Worker } from "node:worker_threads";

import ResolveEntryFile from "../../Entry/Function/ResolveEntryFile.js";

import ExitCodeName from "../../Lifecycle/Function/ExitCodeName.js";

import RunPort from "../../Port/Function/RunPort.js";

import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";

import type WorkerRunOptions from "../Interface/WorkerRunOptions.js";

/** Hosts the upstream browser DOM extension-host worker over MessagePort. */
export default async (Options: WorkerRunOptions): Promise<() => void> => {
	const CloseListeners = new Set<() => void>();

	let PortClosed = false;

	let Closing = false;

	const NotifyClosed = (): void => {
		if (PortClosed) return;

		PortClosed = true;

		for (const Listener of CloseListeners) {
			try {
				Listener();
			} catch (Error) {
				console.error(
					"[cocoon] browser worker close listener failed:",

					Error,
				);
			}
		}

		CloseListeners.clear();
	};

	const Instance = new Worker(
		pathToFileURL(ResolveEntryFile("Worker/Entry/BrowserWorkerEntry.js")),

		{
			workerData: { Out: Options.Out },
		},
	);

	Instance.on("error", (Error: Error) => {
		console.error("[cocoon] browser worker hosting error:", Error);

		NotifyClosed();
	});

	Instance.on("exit", (Code: number) => {
		if (Code !== 0 && !Closing) {
			console.error(
				`[cocoon] browser worker hosting exited with code ${Code} (${ExitCodeName(Code)})`,
			);
		}

		NotifyClosed();
	});

	const Channel = await new Promise<any>((Resolve, Reject) => {
		const OnMessage = (Value: any) => {
			if (
				Value &&
				typeof Value.on === "function" &&
				typeof Value.postMessage === "function"
			) {
				Instance.off("message", OnMessage);

				Instance.off("exit", OnExit);

				Resolve(Value);
			}
		};

		const OnExit = (Code: number) => {
			Instance.off("message", OnMessage);

			Reject(
				new Error(
					`Cocoon:Worker:Browser:NoPort:${Code}:${ExitCodeName(Code)}`,
				),
			);
		};

		Instance.on("message", OnMessage);

		Instance.once("exit", OnExit);

		// The upstream worker factory waits for this message before it creates
		// and posts its MessagePort back to the host.
		Instance.postMessage({ data: new Map(), type: "vscode.init" });
	});

	const Port: MessagePortLike = {
		Close: () => {
			Closing = true;

			try {
				Channel.close();
			} catch {}

			try {
				Instance.terminate();
			} catch {}

			NotifyClosed();
		},

		Send: (Bytes) => {
			try {
				// Copy the exact byte range into a plain `ArrayBuffer`; posting a
				// `Uint8Array`/`Buffer` arrives as a `Uint8Array` in the worker and
				// the upstream browser worker only accepts `data instanceof
				// ArrayBuffer` (see `extensionHostWorker.js` `channel.port1`).
				const Copy = new Uint8Array(Bytes.byteLength);

				Copy.set(Bytes);

				const Data = Copy.buffer;

				Channel.postMessage(Data, [Data]);
			} catch (Error) {
				console.error("[cocoon] browser worker send failed:", Error);
			}
		},

		onClose: (Next) => {
			if (PortClosed) {
				Next();

				return;
			}

			CloseListeners.add(Next);
		},

		onMessage: (Next) => {
			Channel.on("message", (Data: any) => {
				Next(
					Data instanceof Uint8Array
						? Data
						: new Uint8Array(Data as ArrayBufferLike),
				);
			});

			Channel.on("messageerror", (Error: unknown) => {
				console.error("[cocoon] browser worker message error:", Error);
			});

			Channel.on("close", NotifyClosed);

			Channel.start();
		},
	};

	const DetachSink = Options.AttachExtensionHostSink?.(Port);

	const ClosePort = await RunPort({ ...Options, Port });

	return () => {
		try {
			DetachSink?.();
		} catch (Error) {
			console.error(
				"[cocoon] browser worker ext-host sink detach failed:",

				Error,
			);
		}

		ClosePort();
	};
};
