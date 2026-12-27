/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/BrowserWorkerSource.ts: thin DOM-worker shim over the upstream browser extension-host worker original.
 *
 * @module Bootstrap/Cocoon/Worker/Function/BrowserWorkerSource
 *
 * ## Contract
 *
 * - `BrowserWorkerSource() -> string`: inline ESM worker bootstrap that
 *   - installs the minimal DOM `DedicatedWorkerGlobalScope` surface the
 *     upstream `vs/workbench/api/worker/extensionHostWorker.js` original reads
 *     at module load (`self`, `close`, `postMessage`, `importScripts`,
 *     `addEventListener`/`removeEventListener`/`dispatchEvent`, and a
 *     `fetch`-backed `XMLHttpRequest` only when the runtime has none);
 *   - imports the upstream browser worker original from `Out` and calls its
 *     exported `create()` factory, wiring `self.onmessage` exactly as the
 *     upstream `extensionHostWorkerMain.ts` entry does;
 *   - forwards `worker_threads.parentPort` messages to `self.onmessage` after
 *     the handler is installed so the host's `vscode.init` message is never
 *     dropped.
 * - No extension-host or API logic is reimplemented here; the upstream worker
 *   original owns the Ready/InitData/Initialized handshake, `ExtensionHostMain`
 *   and the browser ext-host services.
 *
 * ## Limits
 *
 * - The browser original normally runs in a browser Worker with native
 *   `XMLHttpRequest`, `IndexedDB` and `caches`; under Node `worker_threads`
 *   only `fetch`, `MessageChannel`, `Blob`, `URL` and `structuredClone` are
 *   native. `XMLHttpRequest` is shimmed over `fetch`; IndexedDB/caches are not
 *   provided and browser-only extension code paths that require them are not
 *   emulated.
 * - `self.Worker` is intentionally left undefined so the upstream
 *   `NestedWorker` polyfill branch is used for nested extension workers.
 */

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

const Source = `import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { Out } = workerData ?? {};
const Scope = globalThis;

Scope.self = Scope;
Scope.close = () => { try { process.exit(0); } catch {} };
Scope.postMessage = (Value, Transfer) => parentPort.postMessage(Value, Transfer ?? []);
Scope.importScripts = () => { throw new Error("'importScripts' has been blocked"); };

if (typeof Scope.addEventListener !== "function") Scope.addEventListener = () => {};
if (typeof Scope.removeEventListener !== "function") Scope.removeEventListener = () => {};
if (typeof Scope.dispatchEvent !== "function") Scope.dispatchEvent = () => true;

if (typeof Scope.XMLHttpRequest !== "function") {
	Scope.XMLHttpRequest = class XMLHttpRequest {
		constructor() {
			this.readyState = 0;
			this.status = 0;
			this.statusText = "";
			this.responseText = "";
			this.response = null;
			this.responseType = "";
			this.responseURL = "";
			this.onload = null;
			this.onerror = null;
			this.onreadystatechange = null;
			this._headers = {};
			this._controller = new AbortController();
		}
		open(Method, URL) {
			this._method = Method;
			this._url = String(URL);
			this.readyState = 1;
		}
		setRequestHeader(Name, Value) {
			this._headers[Name] = Value;
		}
		getResponseHeader(Name) {
			return this._responseHeaders ? this._responseHeaders.get(Name.toLowerCase()) : null;
		}
		getAllResponseHeaders() {
			if (!this._responseHeaders) return "";
			return [...this._responseHeaders.entries()].map(([Key, Value]) => Key + ": " + Value).join("\\r\\n");
		}
		abort() {
			this._controller.abort();
		}
		send(Body) {
			const Init = { method: this._method ?? "GET", headers: this._headers, signal: this._controller.signal };
			if (Body !== undefined && Body !== null && this._method !== "GET" && this._method !== "HEAD") Init.body = Body;
			fetch(this._url, Init).then(async (Response) => {
				this.status = Response.status;
				this.statusText = Response.statusText;
				this.responseURL = Response.url;
				this._responseHeaders = Response.headers;
				const Text = await Response.text();
				this.responseText = Text;
				if (this.responseType === "arraybuffer") {
					this.response = new TextEncoder().encode(Text).buffer;
				} else if (this.responseType === "json") {
					try { this.response = JSON.parse(Text); } catch { this.response = null; }
				} else {
					this.response = Text;
				}
				this.readyState = 4;
				this.onreadystatechange?.();
				this.onload?.();
			}).catch((Error) => {
				this.readyState = 4;
				this.onerror?.(Error);
				this.onreadystatechange?.();
			});
		}
	};
}

process.env["LAND_VSCODE_OUT"] = Out;
process.env["${ProtocolEnvironment.WillSendMessagePort}"] = "${ProtocolEnvironment.Enabled}";
Scope._VSCODE_FILE_ROOT = Out;

const Module = await import(pathToFileURL(path.join(Out, "vs/workbench/api/worker/extensionHostWorker.js")).href);
const Host = Module.create();
Scope.onmessage = (Event) => Host.onmessage(Event?.data);
parentPort.on("message", (Value) => { Scope.onmessage?.({ data: Value }); });
`;

/** Inline browser-worker bootstrap source (ESM). */
export default (): string => Source;
