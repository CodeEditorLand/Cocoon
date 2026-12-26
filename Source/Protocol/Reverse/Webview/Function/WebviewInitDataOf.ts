/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/WebviewInitDataOf.ts: WebviewInitDataOf.
 *
 * @module Protocol/Reverse/Webview/Function/WebviewInitDataOf
 */

/** Normalizes a restored webview panel's `initData` for `$deserializeWebviewPanel`. */

export default (Value: any): any => {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)

			? Value
			: {};

	const PanelOptions = Raw.panelOptions ?? Raw.options;

	const WebviewOptions = Raw.webviewOptions ?? Raw.contentOptions;

	return {
		...Raw,

		active: Raw.active === true,

		panelOptions:
			PanelOptions &&
			typeof PanelOptions === "object" &&
			!Array.isArray(PanelOptions)

				? PanelOptions
				: {},

		title: typeof Raw.title === "string" ? Raw.title : "",

		webviewOptions:
			WebviewOptions &&
			typeof WebviewOptions === "object" &&
			!Array.isArray(WebviewOptions)

				? WebviewOptions
				: {},
	};
};
