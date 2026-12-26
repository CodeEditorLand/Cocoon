/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NewWebviewHandle.ts: NewWebviewHandle.
 *
 * @module Protocol/Reverse/Webview/Function/NewWebviewHandle
 */

/** Generates a fresh webview panel handle for legacy restore payloads. */

export default (): string => {

	const Crypto = (globalThis as any).crypto;

	if (Crypto && typeof Crypto.randomUUID === "function") {
		return Crypto.randomUUID();
	}

	return `land-webview-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};
