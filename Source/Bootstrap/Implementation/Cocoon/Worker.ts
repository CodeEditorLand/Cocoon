/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker.ts: worker_threads hosting + MessagePort transport.
 *
 * @module Bootstrap/Cocoon/Worker
 *
 * ## Contract
 *
 * - `Worker/Entry/WorkerEntry.ts` (compiled to `Target/.../Worker/Entry/WorkerEntry.js`):
 *   real ESM worker bootstrap module started by `RunWorker` as a worker file; it
 *   - relies on the worker's inherited process environment, sets `LAND_VSCODE_OUT` and
 *     `VSCODE_WILL_SEND_MESSAGE_PORT=1`, and sets `_VSCODE_FILE_ROOT`;
 *   - installs `process.parentPort` (Electron-style `{ ports }` message event)
 *     over `worker_threads.parentPort`, wrapping the received Node
 *     `MessagePort` so `port.on("message", (e) => e.data)` and
 *     `port.postMessage(bytes)` match what `extensionHostProcess.js` expects;
 *   - imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 * - `Worker/Entry/BrowserWorkerEntry.ts` (compiled beside `WorkerEntry.js`): real
 *   ESM DOM-worker shim module started by `RunBrowserWorker`; it installs the
 *   `DedicatedWorkerGlobalScope` surface and imports the upstream
 *   `vs/workbench/api/worker/extensionHostWorker.js` original from `Out`.
 * - `RunWorker({ Out, InitData, Load, Start }) -> Promise<() => void>`: creates
 *   a `MessageChannel`, spawns the worker entry file, transfers
 *   `port2` to the worker (`postMessage(port2, [port2])`), and runs `RunPort`
 *   over `port1` (bytes in `onMessage`, `postMessage` out). Returns cleanup
 *   closing the port and terminating the worker. Worker `error`/`exit` and
 *   MessagePort `messageerror` are logged; transport loss closes the port and
 *   notifies `RunPort` through `onClose`.
 * - `ResolveWorkerEntry(Out) -> WorkerEntrySelection`: one selection rule for
 *   every hosting plan and build flavor - the upstream browser DOM worker
 *   original `vs/workbench/api/worker/extensionHostWorker.js` when the Rest
 *   output carries it (flavor `ExtensionHostWorker`), otherwise the upstream
 *   Node entry `vs/workbench/api/node/extensionHostProcess.js`.
 * - `RunWorker({ Out, InitData, Load, Start }) -> Promise<() => void>`:
 *   delegates to `RunBrowserWorker` when `ResolveWorkerEntry` selects the
 *   browser entry (`BrowserWorkerEntry` DOM-worker shim over the upstream
 *   `extensionHostWorker.js` original, upstream `vscode.init` handshake, the
 *   port it posts back wrapped as `MessagePortLike`, then `RunPort`); otherwise
 *   runs the Node path described below.
 * - Both paths call the optional `AttachExtensionHostSink(Port)` option once
 *   the worker port is established and before `RunPort`; `Main.ts` registers
 *   that port as the `Protocol/Server` ext-host sink (`AttachExtHost`) and
 *   starts the Vine gRPC server, so raw ext-host frames relay to the stock
 *   renderer (`QueueExtHostReply`), renderer `extensionHostMessage` frames
 *   reach the worker port (`SendToExtHost`), and the returned cleanup runs the
 *   detach before closing the port.
 * - `MUST` refuse a non-MessagePort transport at the caller (`Main.ts` throws
 *   `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`).
 *
 * ## Limits
 *
 * - The Node path hosts `extensionHostProcess.js` inside a Node worker thread;
 *   the browser path hosts the upstream `extensionHostWorker.js` original
 *   under the same `worker_threads` worker with a DOM-worker shim, so browser
 *   globals it does not provide (`IndexedDB`, `caches`) remain unavailable.
 * - No worker restart/reconnect; a worker crash closes the transport and the
 *   composition root decides whether to exit.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Worker/`; this
 * module is the compatibility barrel re-exporting the interfaces and functions.
 */

export type { default as WorkerRunOptions } from "./Worker/Interface/WorkerRunOptions.js";

export type { default as WorkerEntryKind } from "./Worker/Type/WorkerEntryKind.js";

export type { default as WorkerEntrySelection } from "./Worker/Interface/WorkerEntrySelection.js";

export { default as ResolveWorkerEntry } from "./Worker/Function/ResolveWorkerEntry.js";

export { default as RunBrowserWorker } from "./Worker/Function/RunBrowserWorker.js";

export { default as RunWorker } from "./Worker/Function/RunWorker.js";
