/**
 * # Cocoon/Source/Protocol/Reverse/Wiring/RegisterShowTextDocumentResolver.ts: RegisterShowTextDocumentResolver.
 *
 * @module Protocol/Reverse/Wiring/RegisterShowTextDocumentResolver
 */

// `$tryShowTextDocument` replies must carry the ext-host editor id that
// `ExtHostDocumentsAndEditors.getEditor(id)` knows. `Protocol/Relay` cannot
// import `EditorFlow` directly (the `Server` module imports Relay), so it
// exposes a resolver hook and this module wires in the live editor mirror.

import { RegisterShowTextDocumentResolver } from "../../Relay.js";

import ResolveEditorIDForURI from "../../EditorFlow/Editor/Function/ResolveEditorIDForURI.js";

export default RegisterShowTextDocumentResolver(ResolveEditorIDForURI);
