/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ProviderArrayOf.ts: ProviderArrayOf.
 *
 * @module Protocol/Reverse/Provider/Function/ProviderArrayOf
 */

// =========================================================================
// Chat/LM/testing/notebook provider pulls and callbacks.
//
// Chat resource pulls:
//   The stock renderer's `MainThreadChatAgents2`
//   (registerPromptFileProvider/onDidChangePromptFiles and the `provide*`
//   getters) sends
//   `ExtHostChatProvider$providePromptFiles` (alias
//   `ExtHostChatAgents2$providePromptFiles`) -> `ExtHostChatAgents2.
//   $providePromptFiles(handle, type, context, token)`, which invokes the
//   extension's registered prompt-file provider (`provideCustomAgents`/
//   `provideInstructions`/`providePromptFiles`/`provideSkills`/`provideHooks`)
//   and answers the resource DTO array. Change notifications
//   `ExtHostChatAgents2$onDidChangeCustomAgents`/`Instructions`/`Skills`/
//   `SlashCommands`/`Hooks`/`Plugins` clear the ext host's cached
//   `_customAgents`/... promise and fire the extension-facing event.
//   State machine: ProviderRegistered -> ResourcesPulled -> RegistryMerged ->
//   ChangeNotified; a missing handle rejects with MissingHandle and an
//   unknown shape falls back to `{}` context.
//
// LanguageModel callbacks:
//   `ExtHostEmbeddings$provideEmbeddings(handle, input, token)` runs the
//   extension embeddings provider (number[][] reply);
//   `ExtHostLanguageModelTools$invokeTool(dto, token)` (alias
//   `ExtHostChatSkills$invokeTool`) runs the extension tool handler
//   (`LanguageModelToolResult` DTO reply), with `$handleToolStream`,
//   `$prepareToolInvocation` and `$countTokensForInvocation` mapped too;
//   `ExtHostAiRelatedInformation$provideAiRelatedInformation(handle, query,
//   token)` runs one related-information provider;
//   `ExtHostAiEmbeddingVector$provideAiEmbeddingVector(handle, strings, token)`
//   runs the AI embedding-vector provider. Chat-model handlers map
//   `ExtHostChatProvider$provideLanguageModelChatInfo(vendor, options, token)`
//   (also fills the ext host `_localModels` cache), `$provideTokenLength`,
//   `$isFileIgnored`, `$startChatRequest`, `$cancelLanguageModelChatRequest`,
//   `$acceptResponsePart` and `$acceptResponseDone` so a chat request can
//   stream parts back to the requesting extension. State machine:
//   ProviderRegistered -> CallbackRequested -> ReplyForwarded; a failed
//   ext-host call rejects the route and Mountain surfaces it as an explicit
//   error.
//
// Testing coverage details:
//   `test.getCoverageDetails` (alias `ExtHostTesting$getCoverageDetails`) ->
//   `ExtHostTesting.$getCoverageDetails(coverageID, testID, token)`, the
//   vanilla `$getCoverageDetails` pull used by Rest's `ApplyTestCoverage`
//   workbench `TestCoverage` callback and by Mountain's MainThreadTesting
//   `getCoverageDetails` handler. A missing coverage id rejects with
//   MissingCoverageID; `testID` defaults to `undefined`.
//
// Notebook acceptance notifications:
//   `ExtHostNotebook$acceptDocumentAndEditorsDelta` (alias
//   `$acceptDocumentAndEditorsDelta`) -> `ExtHostNotebook.
//   $acceptDocumentAndEditorsDelta({ value: delta })`;
//   `ExtHostNotebookEditors$acceptEditorPropertiesChanged(id, data)` and
//   `$acceptEditorViewColumns(data)`;
//   `ExtHostNotebookDocuments$acceptModelChanged(uri, { value: event },
//   isDirty, newMetadata)`, `$acceptDirtyStateChanged(uri, isDirty)` and
//   `$acceptModelSaved(uri)` (the existing `$acceptModelChanged`/
//   `$acceptDirtyStateChanged`/`$acceptModelSaved` keys stay mapped to
//   `ExtHostDocuments` for text documents);
//   `ExtHostNotebookKernels$acceptNotebookAssociation(handle, uri, value)` and
//   `$acceptKernelMessageFromRenderer(handle, editorId, message)`.
//   State machine: DocumentOpened -> EditorAttached -> PropertiesChanged ->
//   Saved; URIs are normalized with `NormalizeURI` for `URI.revive`.
//
// Limits:
//   - The ext host's `provideCustomAgents`/`provideInstructions`/`provideSkills`/
//     `provideSlashCommands`/`provideHooks`/`providePlugins` methods are
//     in-process API getters that call back into Mountain's MainThreadChat
//     handlers; they are intentionally not reverse routes (calling them from
//     Mountain would only echo the Mountain registries). Only
//     `$providePromptFiles` is a provider pull.
//   - `ExtHostNotebookDocuments$acceptModelChanged` and the notebook
//     `$acceptDirtyStateChanged`/`$acceptModelSaved` routes accept only the
//     prefixed names because the unprefixed names belong to
//     `ExtHostDocuments`.
//   - The routes forward payloads as-is; Mountain owns the DTO normalization
//     (empty `cells` in `addedDocuments`, default `source`/`sessionTypes`).
// =========================================================================

/** Unwraps a `{ value: [...] }` serializable-buffer envelope or a bare array. */

export default (Value: any): any[] => {
	if (Array.isArray(Value)) {
		return Value;
	}

	if (Value && Array.isArray(Value.value)) {
		return Value.value;
	}

	return [];
};
