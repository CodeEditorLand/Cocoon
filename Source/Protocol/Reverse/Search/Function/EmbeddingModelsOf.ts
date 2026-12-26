/**
 * # Cocoon/Source/Protocol/Reverse/Search/Function/EmbeddingModelsOf.ts: EmbeddingModelsOf.
 *
 * @module Protocol/Reverse/Search/Function/EmbeddingModelsOf
 */

// ===== End extension activation =====

// ===== Embedding-model notifications and AI settings search (append-only) =====
//
// Contract (verified against the compiled
// `vs/workbench/api/common/extHostEmbedding.js`, `extHostEmbeddingVector.js`,
// `extHostAiSettingsSearch.js` and `extHost.protocol.js`):
// - `ExtHostEmbeddings$acceptEmbeddingModels(models)` (notification, alias
//   `$acceptEmbeddingModels`) -> `ExtHostEmbeddings.$acceptEmbeddingModels(
//   models)`: replaces the ext host's `_allKnownModels` set and fires
//   `vscode.lm.onDidChangeEmbeddingModels` (`vscode.lm.embeddingModels`).
//   `models` is a `string[]` of registered embedding-model identifiers
//   (vanilla `MainThreadEmbeddings` sends
//   `Array.from(embeddingsService.allProviders)`). Mountain sends it from
//   `MainThreadLanguageModels::RefreshEmbeddingModelSet` after
//   `registerEmbeddingProvider` / `unregisterEmbeddingProvider` (and the
//   `LanguageModel::RegisterEmbeddingsProvider` trait path) when the model-id
//   set differs from the last announced set. State machine:
//   ProviderRegistered -> ModelsChanged -> Notified.
// - `ExtHostAiSettingsSearch$startSearch(handle, query, option, token)`
//   (request, alias `$startSearch`) ->
//   `ExtHostAiSettingsSearch.$startSearch(handle, query, option, token)`: runs
//   the registered settings-search provider; `handle` is required, `query`
//   defaults to `""`, `option` defaults to `{ embeddingsOnly: false, limit: 5 }`
//   (vanilla `AiSettingsSearchService.MAX_PICKS`). The ext host streams results
//   back through the existing `handleSearchResult` MainThread effect. Mountain
//   sends it from the `startAiSettingsSearch` Track effect in
//   `MainThreadLanguageModels` to every registered settings-search provider;
//   state machine: ProviderRegistered -> SearchStarted -> ResultsStreamed.
// - Limits: Sky's `InstallSearch` bridge dispatches `startAiSettingsSearch`
//   through `DispatchFrontendCommand` (the workbench settings editor reaches
//   the sender through that effect); the `token` argument is the
//   request-scoped `CancellationTokenStub`, but Mountain's fan-out does not
//   link its `searchId` cancel dispatch to the in-flight `$startSearch`
//   request, so cancelling stops only further providers. A failed
//   per-provider `$startSearch` is skipped by Mountain and absent from the
//   returned provider list; results are not awaited by the sender (they
//   arrive asynchronously through `handleSearchResult`).

/** Normalizes the `$acceptEmbeddingModels` payload into a model-id list. */

export default (Payload: any): string[] => {

	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw =
			Payload.length === 1 && Array.isArray(Payload[0])

				? Payload[0]
				: Payload;
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.models ?? Payload.value ?? [];
	}

	const Items = Array.isArray(Raw) ? Raw : [];

	const Models: string[] = [];

	for (const Each of Items) {
		const Model =
			typeof Each === "string"
				? Each
				: (Each?.model ?? Each?.id ?? Each?.value);

		if (
			typeof Model === "string" &&
			Model.length > 0 &&
			!Models.includes(Model)
		) {
			Models.push(Model);
		}
	}

	return Models;
};
