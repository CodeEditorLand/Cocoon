/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackTabDTOOf.ts: ExtHostCallbackTabDTOOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackTabDTOOf
 */

import ExtHostCallbackArgumentOf from "./ExtHostCallbackArgumentOf.js";

import ExtHostCallbackTextOf from "./ExtHostCallbackTextOf.js";

/** Normalizes a browser-tab DTO for `ExtHostBrowsers`. */

export default (Payload: any): any => {

	const Raw =
		ExtHostCallbackArgumentOf(Payload, 0, "dto") ??
		ExtHostCallbackArgumentOf(Payload, 0, "tab") ??
		(Array.isArray(Payload) ? Payload[0] : Payload);

	const Source = Raw && typeof Raw === "object" ? Raw : {};

	return {
		favicon: Source.favicon ?? Source.Favicon ?? Source.icon ?? null,

		id: ExtHostCallbackTextOf(
			Source.id ?? Source.ID ?? Source.browserId ?? Source.handle,
		),

		title: ExtHostCallbackTextOf(Source.title ?? Source.Title),

		url:
			ExtHostCallbackTextOf(Source.url ?? Source.URL ?? Source.uri) ||
			"about:blank",
	};
};
