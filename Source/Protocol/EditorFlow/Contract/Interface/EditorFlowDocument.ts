/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Interface/EditorFlowDocument.ts: EditorFlowDocument.
 *
 * @module Protocol/EditorFlow/Contract/Interface/EditorFlowDocument
 */

import type DocumentLifecyclePhase from "../Type/DocumentLifecyclePhase.js";

/** One mirrored document. */

export default interface EditorFlowDocument {

	Uri: any;

	Key: string;

	Version: number;

	IsDirty: boolean;

	IsReadonly: boolean;

	LanguageID: string;

	Lines: string[];

	Phase: DocumentLifecyclePhase;
}
