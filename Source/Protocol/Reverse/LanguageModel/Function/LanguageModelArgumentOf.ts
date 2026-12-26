/**
 * # Cocoon/Source/Protocol/Reverse/LanguageModel/Function/LanguageModelArgumentOf.ts: LanguageModelArgumentOf.
 *
 * @module Protocol/Reverse/LanguageModel/Function/LanguageModelArgumentOf
 */

// =========================================================================
// Language-model chat model/access notifications and tool-list
// notifications.
//
// Contract:
// - `ExtHostChatProvider$onChatModelsChange` (notification) ->
//   `ExtHostLanguageModels.$onChatModelsChange()`, which fires the ext host's
//   `onDidChangeProviders` event (`vscode.lm.onDidChangeChatModels`). Mountain
//   sends it from `registerLanguageModelProvider` and `onLMProviderChange`.
//   `ExtHostChatProvider` is the runtime `ExtHostContext` key that
//   `extHost.api.impl.js` binds to the `ExtHostLanguageModels` instance
//   (`ExtHostContext.ExtHostChatProvider`); the compiled
//   `extHost.protocol.js` has no `ExtHostLanguageModels` proxy key.
// - `ExtHostChatProvider$updateModelAccesslist` (notification) ->
//   `ExtHostLanguageModels.$updateModelAccesslist(data)` where `data` is an
//   array of `{ from, to, enabled }`; `from`/`to` are normalized to the
//   ext-host `ExtensionIdentifier` record `{ value, _lower }` so
//   `ExtensionIdentifierMap`/`Set` lookups work. Mountain sends it from
//   `selectChatModels` when a stored internal auth session exists for the
//   provider extension.
// - `ExtHostLanguageModelTools$onDidChangeTools` (notification) ->
//   `ExtHostLanguageModelTools.$onDidChangeTools(tools)`, the vanilla
//   `getToolDtos()` array shape (`id`, `displayName`, `modelDescription`,
//   `inputSchema`, `tags`, `fullReferenceName`, `source`, ...). Mountain sends
//   it after `registerTool`/`registerToolWithDefinition`/`unregisterTool`.
// - The chat streaming routes (`$startChatRequest`, `$acceptResponsePart`,
//   `$acceptResponseDone`, `$provideLanguageModelChatInfo`,
//   `$provideTokenLength`, `$isFileIgnored`, `$cancelLanguageModelChatRequest`)
//   already exist in the provider-pull section; the chat request state machine is
//   `started -> streaming -> done | errored | cancelled`.
//
// Limits:
// - `$onChatModelsChange` carries no model list; the ext host re-pulls through
//   `$provideLanguageModelChatInfo`/`$selectChatModels` when it needs data.
// - `$updateModelAccesslist` only reflects sessions stored in Mountain's
//   authentication registry; authentication-access-service changes have no
//   reverse source yet.
// =========================================================================

/** Reads one positional or named language-model argument. */

export default (
	Payload: any,

	Index: number,

	Key: string,
): any => {

	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
