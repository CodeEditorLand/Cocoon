/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Function/IsInsetMessagePayload.ts: IsInsetMessagePayload.
 *
 * @module Protocol/Reverse/Inset/Function/IsInsetMessagePayload
 */

// ===== End window focus/active state routes =====

// ===== Editor-inset reverse callbacks (append-only) =====
//
// Contract (verified against the compiled `extHostCodeInsets.js`,
// `mainThreadCodeInsets.js`, `extHost.protocol.js` and the ext-host protocol
// source):
// - `ExtHostEditorInsetsShape.$onDidDispose(handle)` is called by the main
//   thread when the editor hosting an inset goes away (model change/dispose).
//   Routes `ExtHostEditorInsets$onDidDispose`, `$onDidDispose` and
//   `editorInsets.onDidDispose` (notification) ->
//   `ExtHostEditorInsets.$onDidDispose(handle)`.
// - `ExtHostEditorInsetsShape.$onDidReceiveMessage(handle, message)` is called
//   by the main thread for a message posted inside an inset webview. Routes
//   `ExtHostEditorInsets$onDidReceiveMessage` and
//   `editorInsets.onDidReceiveMessage` (notification) ->
//   `ExtHostEditorInsets.$onDidReceiveMessage(handle, message)`.
// - The bare `$onDidReceiveMessage` key was historically mapped to
//   `ExtHostWebviews.$onMessage(handle, json, buffers)`. It stays the webview
//   route for unmarked payloads; a payload carrying
//   `shape: "ExtHostEditorInsets"`, `inset: true`, `editorInset: true` or
//   `kind: "editorInset"` is routed to
//   `ExtHostEditorInsets.$onDidReceiveMessage` instead. This preserves the
//   existing webview senders while letting an inset sender use the bare
//   workbench spelling.
// - Handles are numeric (`CallbackHandleOf` accepts numeric strings); a missing
//   handle rejects with `InvalidArgument`. The inset `message` is forwarded
//   as-is (no webview buffer envelope, matching
//   `mainThreadCodeInsets.$onDidReceiveMessage(handle, msg.message)`).
// - State machine: `InsetCreated -> MessageDelivered | DisposedNotified`.
//   Sky's `InstallEditorOperations` registers the canonical
//   `sky://editor/inset-*` inbound channels; Mountain's `MainThreadEditors`
//   emits none (the generated MainThread ownership gate refused every
//   editor/tab/inset wire method and the stock renderer owns the flow).

/** Whether a bare `$onDidReceiveMessage` payload addresses an editor inset. */

export default (Payload: any): boolean => {
	if (!Payload || typeof Payload !== "object" || Array.isArray(Payload)) {
		return false;
	}

	return (
		Payload.shape === "ExtHostEditorInsets" ||
		Payload.inset === true ||
		Payload.editorInset === true ||
		Payload.kind === "editorInset"
	);
};
