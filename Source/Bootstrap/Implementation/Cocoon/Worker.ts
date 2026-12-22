/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker.ts: worker_threads hosting + MessagePort transport.
 *
 * @module Bootstrap/Cocoon/Worker
 *
 * ## Contract
 *
 * - `WorkerSource() -> string`: inline ESM worker bootstrap that
 *   - copies `workerData.Env` into `process.env`, sets `LAND_VSCODE_OUT` and
 *     `VSCODE_WILL_SEND_MESSAGE_PORT=1`, and sets `_VSCODE_FILE_ROOT`;
 *   - installs `process.parentPort` (Electron-style `{ ports }` message event)
 *     over `worker_threads.parentPort`, wrapping the received Node
 *     `MessagePort` so `port.on("message", (e) => e.data)` and
 *     `port.postMessage(bytes)` match what `extensionHostProcess.js` expects;
 *   - imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 * - `RunWorker({ Out, InitData, Load, Start }) -> Promise<() => void>`: creates
 *   a `MessageChannel`, spawns the worker with `WorkerSource()`, transfers
 *   `port2` to the worker (`postMessage(port2, [port2])`), and runs `RunPort`
 *   over `port1` (bytes in `onMessage`, `postMessage` out). Returns cleanup
 *   closing the port and terminating the worker. Worker `error`/`exit` and
 *   MessagePort `messageerror` are logged; transport loss closes the port and
 *   notifies `RunPort` through `onClose`.
 * - `MUST` refuse a non-MessagePort transport at the caller (`Main.ts` throws
 *   `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`).
 *
 * ## Limits
 *
 * - Hosts the Node `extensionHostProcess.js` entry inside a Node worker thread;
 *   the browser `vs/workbench/api/worker/extensionHostWorker.js` DOM variant is
 *   not wired.
 * - No worker restart/reconnect; a worker crash closes the transport and the
 *   composition root decides whether to exit.
 */

import { MessageChannel, Worker } from "node:worker_threads";

import { ExitCodeName } from "./Lifecycle.js";

import { ProtocolEnvironment, RunPort, type MessagePortLike } from "./Port.js";

/** Options for the worker hosting path. */
export interface WorkerRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}

/** Inline worker bootstrap source (ESM). */
export function WorkerSource(): string {

	return `import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { Out, Env } = workerData ?? {};

if (Env) {
	for (const [Key, Value] of Object.entries(Env)) {
		if (typeof Value === "string") process.env[Key] = Value;
	}
}

process.env["LAND_VSCODE_OUT"] = Out;
process.env["${ProtocolEnvironment.WillSendMessagePort}"] = "${ProtocolEnvironment.Enabled}";
globalThis._VSCODE_FILE_ROOT = Out;

if (!process.parentPort) {
	process.parentPort = {
		on(Event, Fn) {
			if (Event !== "message") return;
			parentPort.on("message", (Port) => {
				const Wrapped = {
					on(Name, Callback) {
						if (Name === "message") {
							Port.on("message", (Data) => Callback({ data: Data }));
						} else {
							Port.on(Name, Callback);
						}
					},
					postMessage(Value) { Port.postMessage(Value); },
					start() { Port.start?.(); },
				};
				Fn({ ports: [Wrapped] });
			});
		},
	};
}

await import(pathToFileURL(path.join(Out, "vs/workbench/api/node/extensionHostProcess.js")).href);
`;
}

/** Runs the extension host in a worker_threads Worker over MessagePort. */
export async function RunWorker(
	Options: WorkerRunOptions,
): Promise<() => void> {

	const Channel = new MessageChannel();

	const CloseListeners = new Set<() => void>();

	let PortClosed = false;

	const NotifyClosed = (): void => {
		if (PortClosed) return;

		PortClosed = true;

		for (const Listener of CloseListeners) {
			try {
				Listener();
			} catch (Error) {
				console.error("[cocoon] worker close listener failed:", Error);
			}
		}

		CloseListeners.clear();
	};

	Channel.port1.on("close", NotifyClosed);

	const Environment: Record<string, string> = {};

	for (const [Key, Value] of Object.entries(process.env)) {
		if (typeof Value === "string") Environment[Key] = Value;
	}

	const Instance = new Worker(WorkerSource(), {
		eval: true,

		workerData: { Env: Environment, Out: Options.Out },
	});

	Instance.on("error", (Error: Error) => {
		console.error("[cocoon] worker hosting error:", Error);

		NotifyClosed();
	});

	Instance.on("exit", (Code: number) => {
		if (Code !== 0) {
			console.error(
				`[cocoon] worker hosting exited with code ${Code} (${ExitCodeName(Code)})`,
			);
		}

		NotifyClosed();
	});

	Instance.postMessage(Channel.port2, [Channel.port2]);

	const Port: MessagePortLike = {
		Close: () => {
			try {
				Channel.port1.close();
			} catch {}

			try {
				Instance.terminate();
			} catch {}

			NotifyClosed();
		},

		Send: (Bytes) => {
			try {
				Channel.port1.postMessage(Bytes);
			} catch (Error) {
				console.error("[cocoon] worker send failed:", Error);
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
			Channel.port1.on("message", (Data: any) => {
				Next(Data instanceof Uint8Array ? Data : new Uint8Array(Data));
			});

			Channel.port1.on("messageerror", (Error: unknown) => {
				console.error("[cocoon] worker message error:", Error);
			});

			Channel.port1.start();
		},
	};

	return RunPort({ ...Options, Port });
}
