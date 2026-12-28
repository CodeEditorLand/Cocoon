/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Metadata/Function/DocumentMetadataValueOf.ts: DocumentMetadataValueOf.
 *
 * @module Protocol/Reverse/Documents/Metadata/Function/DocumentMetadataValueOf
 */

// =========================================================================
// Document metadata events.
//
// ## Contract
//
// - `$acceptModelLanguageChanged` (notification) ->
//   `ExtHostDocuments.$acceptModelLanguageChanged(uri, languageId)`. Mountain's
//   `DocumentProvider::Notifications` sends `[uriComponents, languageId]`;
//   `{ uri, languageId }` is accepted too. Vanilla ext host treats a language
//   change as remove + add and fires `onDidRemoveDocument` /
//   `onDidAddDocument`; the mirror updates `LanguageID` only (same lines and
//   identity).
// - `$acceptDirtyStateChanged` -> `$acceptDirtyStateChanged(uri, isDirty)`
//   with `[uriComponents, isDirty]` or `{ uri, isDirty }`; the ext host
//   updates `isDirty` and fires the content-change events with no changes.
//   Dirty state stays consistent with `$acceptModelChanged(uri, event,
//   isDirty)`: both carry Mountain's stored flag (save clears it, revert
//   sends clean in both events).
// - `$acceptReadonlyStateChanged` -> `$acceptReadonlyStateChanged(uri,
//   isReadonly)`; the ext host fires `onDidChangeDocumentReadonly` only when
//   the value flips.
// - `$acceptEncodingChanged` -> `$acceptEncodingChanged(uri, encoding)`; the
//   ext host fires the content-change events with no changes.
// - Each route also accepts the `ExtHostDocuments$<method>` spelling.
// - State machine: DocumentOpen (`$acceptModelAdded`) -> LanguageChanged /
//   ReadonlyChanged / EncodingChanged / DirtyChanged -> DocumentClosed
//   (`$acceptModelRemoved`). A metadata event for a URI that is not in the
//   EditorFlow document mirror raises
//   `Cocoon:Reverse:UnknownDocument:<method>` without calling the ext host.
// - Verified against the compiled Rest ext host
//   (`out/vs/workbench/api/common/extHostDocuments.js`): method names and
//   argument shapes above; `$acceptModelSaved` itself calls
//   `$acceptDirtyStateChanged(uri, false)`.
// =========================================================================

/** Extracts the value argument of a document metadata notification. */

export default (Payload: any, Keys: string[]): any => {

	let Raw: any;

	if (Array.isArray(Payload)) {
		Raw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) {
				Raw = Payload[Key];

				break;
			}
		}

		if (
			Raw === undefined &&
			Payload.event &&
			typeof Payload.event === "object"
		) {
			for (const Key of Keys) {
				if (Payload.event[Key] !== undefined) {
					Raw = Payload.event[Key];

					break;
				}
			}
		}

		if (Raw === undefined && Payload.value !== undefined) {
			Raw = Payload.value;
		}
	}

	return Raw;
};
