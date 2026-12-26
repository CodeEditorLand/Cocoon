/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/LooksLikeCustomEditorHandle.ts: LooksLikeCustomEditorHandle.
 *
 * @module Protocol/Reverse/CustomEditor/Function/LooksLikeCustomEditorHandle
 */

/** True when a value looks like a generated webview/custom-editor handle. */

export default (Value: any): boolean => {

	return (
		typeof Value === "number" ||
		(typeof Value === "string" &&
			(Value.length === 0 ||
				/^[0-9a-fA-F-]{8,}$/.test(Value) ||
				Value.startsWith("cel-") ||
				Value.startsWith("webview")))
	);
};
