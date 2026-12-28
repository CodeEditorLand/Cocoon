/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/WebviewKeyOf.ts: WebviewKeyOf.
 *
 * @module Protocol/Reverse/Webview/Function/WebviewKeyOf
 */

/** Stable webview mirror key (`<kind>:<handle>`). */

export default (Kind: "panel" | "view", Handle: string | number): string => {

	return `${Kind}:${String(Handle)}`;
};
