/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/RunWorker.ts: runs the extension host in a worker thread.
 *
 * @module Bootstrap/Cocoon/Worker/Function/RunWorker
 */

import { pathToFileURL } from "node:url";
import { MessageChannel, Worker } from "node:worker_threads";

import ResolveEntryFile from "../../Entry/Function/ResolveEntryFile.js";
import ExitCodeName from "../../Lifecycle/Function/ExitCodeName.js";
import RunPort from "../../Port/Function/RunPort.js";
import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";
import type WorkerRunOptions from "../Interface/WorkerRunOptions.js";
import ResolveWorkerEntry from "./ResolveWorkerEntry.js";
import RunBrowserWorker from "./RunBrowserWorker.js";

/**
 * Runs the extension host in a worker_threads Worker over MessagePort.
 *
 * The upstream entry is selected once from the Rest output: the browser DOM
 * worker original (`vs/workbench/api/worker/extensionHostWorker.js`) when the
 * tree carries it, otherwise the Node `extensionHostProcess.js` entry. Every
 * hosting plan and build flavor (Reactor and non-Reactor alike) reaches this
 * one function through `RunWorker`.
 */
export default async (Options: WorkerRunOptions): Promise<() => void> => {
	if (ResolveWorkerEntry(Options.Out).Kind === "Browser") {
		return RunBrowserWorker(Options);
	}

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

	// `Worker` inherits a copy of `process.env` by default; do not clone the
	// whole environment into `workerData` only for the worker to copy it back.
	const Instance = new Worker(
		pathToFileURL(ResolveEntryFile("Worker/Entry/WorkerEntry.js")),

		{
			workerData: { Out: Options.Out },
		},
	);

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

	const DetachSink = Options.AttachExtensionHostSink?.(Port);

	const ClosePort = await RunPort({ ...Options, Port });

	return () => {
		try {
			DetachSink?.();
		} catch (Error) {
			console.error(
				"[cocoon] worker ext-host sink detach failed:",

				Error,
			);
		}

		ClosePort();
	};
};
