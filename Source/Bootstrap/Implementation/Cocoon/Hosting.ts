/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting.ts: hosting variant selection.
 *
 * @module Bootstrap/Cocoon/Hosting
 *
 * ## Contract
 *
 * - `HostingPlan(Name?, Env?) -> { Name, Mode, Supported, Reason }`: runtime
 *   hosting selection from `Source/Configuration/Variants.ts`
 *   `HostingFor`/`HostingVariants`:
 *   - `CocoonInProcess` -> `InProcess` (supported; `Main.ts` imports the
 *     extension host in-process);
 *   - `CocoonChild` -> `Child` (supported; `RunChild` sets `_VSCODE_FILE_ROOT`
 *     and imports `extensionHostProcess.js`);
 *   - `WebWorker` -> `Worker` (supported; `Worker.ts` hosts
 *     `extensionHostProcess.js` in a `worker_threads` Worker over MessagePort);
 *   - `ServerChild` -> `External` (supported; the vanilla server owns the
 *     extension-host child, Cocoon hosts nothing and reports it explicitly);
 *   - `None` -> `None` (supported; no extension host on the route);
 *   - `WASM` and unknown names -> `Unsupported` (`Supported: false` retained
 *     rows with reason; `Main.ts` throws `Cocoon:Hosting:<Name>:Unsupported`).
 * - `WASM` stays `Supported: false` because `GroveWASM` routes launch
 *   Mountain's Grove sidecar (`GroveManagement::LaunchAndManageGroveSideCar`,
 *   `ExtensionHostGrove` feature) rather than Cocoon; Mountain
 *   `Extension_Host_Available` owns GroveWASM host availability (true).
 *   `HostingFor` still maps `GroveWASM` to the retained `WASM` row.
 *
 * ## Limits
 *
 * - Selection only; `Main.ts` performs the `InProcess`/`Child`/`Worker`/
 *   `External`/`None` actions and refuses `Unsupported` before any socket or
 *   import.
 * - `WebWorker` hosts the upstream extension host in a worker thread over
 *   MessagePort: `ResolveWorkerEntry` selects the browser DOM
 *   `extensionHostWorker.js` original when the Rest output carries it, else the
 *   Node `extensionHostProcess.js` entry.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Hosting/`; this
 * module is the compatibility barrel re-exporting the type, interface and
 * function.
 */

export type { default as HostingMode } from "./Hosting/Type/HostingMode.js";

export type { default as HostingSelection } from "./Hosting/Interface/HostingSelection.js";

export { default as HostingPlan } from "./Hosting/Function/HostingPlan.js";
