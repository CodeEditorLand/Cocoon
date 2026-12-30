/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Entry/WorkerEntry.ts: Node worker_threads bootstrap entry for the extension host.
 *
 * @module Bootstrap/Cocoon/Worker/Entry/WorkerEntry
 *
 * ## Contract
 *
 * - Compiled by Rest `Compile` to
 *   `Target/Bootstrap/Implementation/Cocoon/Worker/Entry/WorkerEntry.js` and
 *   bundled beside `Main.js` by `prepublishOnly.sh` in Bundle mode; `RunWorker`
 *   starts it as a real worker file (`new Worker(pathToFileURL(<entry>))`).
 * - Sets `LAND_VSCODE_OUT`, `VSCODE_WILL_SEND_MESSAGE_PORT=1` and
 *   `_VSCODE_FILE_ROOT` from the worker's `workerData.Out`.
 * - Installs `process.parentPort` (Electron-style `{ ports }` message event)
 *   over `worker_threads.parentPort`, wrapping the received Node `MessagePort`
 *   so `port.on("message", (event) => event.data)` and `port.postMessage(bytes)`
 *   match what `extensionHostProcess.js` expects.
 * - Imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 *
 * ## Limits
 *
 * - Runs only inside a `worker_threads` worker; `parentPort` is required.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { parentPort, workerData } from "node:worker_threads";

import { WriteEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

const { Out } = (workerData ?? {}) as { Out?: string };

const Output = Out ?? "";

WriteEnvironmentText("LAND_VSCODE_OUT", Output);

WriteEnvironmentText("VSCODE_WILL_SEND_MESSAGE_PORT", "1");

(globalThis as Record<string, unknown>)["_VSCODE_FILE_ROOT"] = Out;

interface WorkerPort {

	on(Name: string, Callback: (Value: unknown) => void): void;

	postMessage(Value: unknown): void;

	start?(): void;
}

const Process = process as unknown as {

	parentPort?: {
		on(
			Event: string,

			Callback: (Value: { ports: unknown[] }) => void,
		): void;
	};
};

if (!Process.parentPort) {

	Process.parentPort = {
		on(Event, Fn) {
			if (Event !== "message") return;

			parentPort?.on("message", (Port: WorkerPort) => {
				Fn({
					ports: [
						{
							on(
								Name: string,

								Callback: (Value: unknown) => void,
							) {
								if (Name === "message") {
									Port.on("message", (Data: unknown) =>
										Callback({ data: Data }),
									);
								} else {
									Port.on(Name, Callback);
								}
							},

							postMessage(Value: unknown) {
								Port.postMessage(Value);
							},

							start() {
								Port.start?.();
							},
						},
					],
				});
			});
		},
	};
}

await import(
	pathToFileURL(
		path.join(Output, "vs/workbench/api/node/extensionHostProcess.js"),
	).href
);
