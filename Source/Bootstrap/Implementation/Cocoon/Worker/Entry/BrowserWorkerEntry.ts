/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Entry/BrowserWorkerEntry.ts: worker_threads bootstrap entry hosting the upstream browser DOM extension-host worker.
 *
 * @module Bootstrap/Cocoon/Worker/Entry/BrowserWorkerEntry
 *
 * ## Contract
 *
 * - Compiled by Rest `Compile` to
 *   `Target/Bootstrap/Implementation/Cocoon/Worker/Entry/BrowserWorkerEntry.js`
 *   and bundled beside `Main.js` by `prepublishOnly.sh` in Bundle mode;
 *   `RunBrowserWorker` starts it as a real worker file.
 * - Installs the minimal DOM `DedicatedWorkerGlobalScope` surface the upstream
 *   `vs/workbench/api/worker/extensionHostWorker.js` original reads at module
 *   load (`self`, `close`, `postMessage`, `importScripts`,
 *   `addEventListener`/`removeEventListener`/`dispatchEvent`, and a
 *   `fetch`-backed `XMLHttpRequest` only when the runtime has none).
 * - Imports the upstream browser worker original from `Out`, calls its exported
 *   `create()` factory, and wires `self.onmessage` exactly as the upstream
 *   `extensionHostWorkerMain.ts` entry does.
 * - Forwards `worker_threads.parentPort` messages to `self.onmessage` after the
 *   handler is installed so the host's `vscode.init` message is never dropped.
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

import path from "node:path";

import { pathToFileURL } from "node:url";

import { parentPort, workerData } from "node:worker_threads";

import { WriteEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

const { Out } = (workerData ?? {}) as { Out?: string };

const Output = Out ?? "";

const Scope = globalThis as unknown as Record<string, any>;

const Parent = parentPort as unknown as {

	postMessage(Value: unknown, Transfer?: unknown[]): void;

	on(Event: string, Callback: (Value: unknown) => void): void;
};

Scope.self = Scope;

Scope.close = () => {

	try {
		process.exit(0);
	} catch {
		/* swallow-policy: justified idempotent worker close */
	}
};

Scope.postMessage = (Value: unknown, Transfer?: unknown[]) =>
	Parent.postMessage(Value, Transfer ?? []);

Scope.importScripts = () => {

	throw new Error("'importScripts' has been blocked");
};

if (typeof Scope.addEventListener !== "function")

	Scope.addEventListener = () => {};

if (typeof Scope.removeEventListener !== "function")

	Scope.removeEventListener = () => {};

if (typeof Scope.dispatchEvent !== "function") Scope.dispatchEvent = () => true;

class XMLHttpRequest {

	readyState = 0;

	status = 0;

	statusText = "";

	responseText = "";

	response: unknown = null;

	responseType = "";

	responseURL = "";

	onload: (() => void) | null = null;

	onerror: ((Error: unknown) => void) | null = null;

	onreadystatechange: (() => void) | null = null;

	private _headers: Record<string, string> = {};

	private _controller = new AbortController();

	private _method: string | undefined;

	private _url: string | undefined;

	private _responseHeaders: Headers | undefined;

	open(Method: string, URL: string): void {
		this._method = Method;

		this._url = String(URL);

		this.readyState = 1;
	}

	setRequestHeader(Name: string, Value: string): void {
		this._headers[Name] = Value;
	}

	getResponseHeader(Name: string): string | null {
		return this._responseHeaders
			? this._responseHeaders.get(Name.toLowerCase())

			: null;
	}

	getAllResponseHeaders(): string {
		if (!this._responseHeaders) return "";

		return [...this._responseHeaders.entries()]
			.map(([Key, Value]) => Key + ": " + Value)
			.join("\r\n");
	}

	abort(): void {
		this._controller.abort();
	}

	send(Body?: unknown): void {
		const Init: RequestInit = {
			headers: this._headers,

			method: this._method ?? "GET",

			signal: this._controller.signal,
		};

		if (
			Body !== undefined &&
			Body !== null &&
			this._method !== "GET" &&
			this._method !== "HEAD"
		)

			Init.body = Body as BodyInit;

		fetch(this._url ?? "", Init)
			.then(async (Response) => {
				this.status = Response.status;

				this.statusText = Response.statusText;

				this.responseURL = Response.url;

				this._responseHeaders = Response.headers;

				const Text = await Response.text();

				this.responseText = Text;

				if (this.responseType === "arraybuffer") {
					this.response = new TextEncoder().encode(Text).buffer;
				} else if (this.responseType === "json") {
					const Decoded = DecodeBoundaryJSON(Text);

					this.response = Decoded.Accept ? Decoded.Value : null;
				} else {
					this.response = Text;
				}

				this.readyState = 4;

				this.onreadystatechange?.();

				this.onload?.();
			})
			.catch((Error: unknown) => {
				this.readyState = 4;

				this.onerror?.(Error);

				this.onreadystatechange?.();
			});
	}
}

if (typeof Scope.XMLHttpRequest !== "function") {

	Scope.XMLHttpRequest = XMLHttpRequest;
}

WriteEnvironmentText("LAND_VSCODE_OUT", Output);

WriteEnvironmentText("VSCODE_WILL_SEND_MESSAGE_PORT", "1");

Scope._VSCODE_FILE_ROOT = Out;

const Host = (
	await import(
		pathToFileURL(
			path.join(Output, "vs/workbench/api/worker/extensionHostWorker.js"),
		).href
	)
).create();

Scope.onmessage = (Event: { data?: unknown } | undefined) =>
	Host.onmessage(Event?.data);

Parent.on("message", (Value: unknown) => {
	Scope.onmessage?.({ data: Value });
});
