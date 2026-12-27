/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/WorkerSource.ts: inline worker bootstrap source.
 *
 * @module Bootstrap/Cocoon/Worker/Function/WorkerSource
 */

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

/**
 * Precompiled inline worker bootstrap source (ESM). The environment keys are
 * module constants, so the template is evaluated once at module load instead
 * of rebuilding the same source string for every worker spawn.
 */
const Source = `import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { Out } = workerData ?? {};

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

/** Inline worker bootstrap source (ESM). */
export default (): string => Source;
