/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/RunWorker.ts: runs the extension host in a worker thread.
 *
 * @module Bootstrap/Cocoon/Worker/Function/RunWorker
 */

import { MessageChannel, Worker } from "node:worker_threads";

import ExitCodeName from "../../Lifecycle/Function/ExitCodeName.js";

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

import RunPort from "../../Port/Function/RunPort.js";

import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";

import type WorkerRunOptions from "../Interface/WorkerRunOptions.js";

import WorkerSource from "./WorkerSource.js";

/** Runs the extension host in a worker_threads Worker over MessagePort. */
export default (async (
	Options: WorkerRunOptions,
): Promise<() => void> => {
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
});
