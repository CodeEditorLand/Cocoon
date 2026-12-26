/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorInitDataOf.ts: CustomEditorInitDataOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorInitDataOf
 */

/** Builds a minimal vanilla custom-editor `initData`. */

export default (Value: any): any => {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)

			? Value
			: {};

	const ContentOptions = Raw.contentOptions ?? Raw.webviewOptions;

	const Options = Raw.options ?? Raw.panelOptions;

	return {
		active: Raw.active === true,

		contentOptions:
			ContentOptions &&
			typeof ContentOptions === "object" &&
			!Array.isArray(ContentOptions)

				? ContentOptions
				: {},

		options:
			Options && typeof Options === "object" && !Array.isArray(Options)

				? Options
				: {},

		title: typeof Raw.title === "string" ? Raw.title : "",
	};
};
