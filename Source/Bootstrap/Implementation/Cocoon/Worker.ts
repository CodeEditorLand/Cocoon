/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker.ts: worker_threads hosting + MessagePort transport.
 *
 * @module Bootstrap/Cocoon/Worker
 *
 * ## Contract
 *
 * - `WorkerSource() -> string`: inline ESM worker bootstrap that
 *   - relies on the worker's inherited `process.env`, sets `LAND_VSCODE_OUT` and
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
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Worker/`; this
 * module is the compatibility barrel re-exporting the interface and functions.
 */

export type { default as WorkerRunOptions } from "./Worker/Interface/WorkerRunOptions.js";

export { default as WorkerSource } from "./Worker/Function/WorkerSource.js";

export { default as RunWorker } from "./Worker/Function/RunWorker.js";
