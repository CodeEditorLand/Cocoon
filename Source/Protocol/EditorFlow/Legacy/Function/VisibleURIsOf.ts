/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/VisibleURIsOf.ts: VisibleURIsOf.
 *
 * @module Protocol/EditorFlow/Legacy/Function/VisibleURIsOf
 */

/** Extracts the visible URI list from a `$acceptVisibleEditorsChanged` payload. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) return Payload;

	const Record = Payload && typeof Payload === "object" ? Payload : {};

	if (Array.isArray(Record.uris)) return Record.uris;

	if (Array.isArray(Record.Uris)) return Record.Uris;

	return [];
};
