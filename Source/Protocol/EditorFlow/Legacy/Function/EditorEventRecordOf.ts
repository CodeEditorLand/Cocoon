/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/EditorEventRecordOf.ts: EditorEventRecordOf.
 *
 * @module Protocol/EditorFlow/Legacy/Function/EditorEventRecordOf
 */

/** Unwraps Mountain's positional or object editor-event payload. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) {
		return Payload[0] && typeof Payload[0] === "object" ? Payload[0] : {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
};
