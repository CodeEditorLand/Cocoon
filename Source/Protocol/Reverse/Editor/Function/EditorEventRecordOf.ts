/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorEventRecordOf.ts: EditorEventRecordOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorEventRecordOf
 */

/** Unwraps Mountain's positional or object editor-event payload. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) {
		return Payload[0] && typeof Payload[0] === "object" ? Payload[0] : {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
};
