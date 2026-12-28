/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/LanguageFeatureLifecycleNotificationRoutes.ts: LanguageFeatureLifecycleNotificationRoutes.
 *
 * @module Protocol/Reverse/Language/Route/LanguageFeatureLifecycleNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import LanguageFeatureInlineRoute from "../Feature/Function/LanguageFeatureInlineRoute.js";

import LanguageFeatureReleaseRoute from "../Feature/Function/LanguageFeatureReleaseRoute.js";

/** Release and inline-completion lifecycle notifications. */

const LanguageFeatureLifecycleNotificationRoutes: Record<string, ReverseRoute> =
	{

		$freeInlineCompletionsList: LanguageFeatureInlineRoute(
			"$freeInlineCompletionsList",
		),

		$handleInlineCompletionDidShow: LanguageFeatureInlineRoute(
			"$handleInlineCompletionDidShow",
		),

		$handleInlineCompletionEndOfLifetime: LanguageFeatureInlineRoute(
			"$handleInlineCompletionEndOfLifetime",
		),

		$handleInlineCompletionPartialAccept: LanguageFeatureInlineRoute(
			"$handleInlineCompletionPartialAccept",
		),

		$handleInlineCompletionRejection: LanguageFeatureInlineRoute(
			"$handleInlineCompletionRejection",
		),

		$handleInlineCompletionSetCurrentModelId: LanguageFeatureInlineRoute(
			"$handleInlineCompletionSetCurrentModelId",
		),

		$handleInlineCompletionSetProviderOption: LanguageFeatureInlineRoute(
			"$handleInlineCompletionSetProviderOption",
		),

		$releaseCallHierarchy: LanguageFeatureReleaseRoute(
			"$releaseCallHierarchy",
		),

		$releaseCodeActions: LanguageFeatureReleaseRoute("$releaseCodeActions"),

		$releaseCodeLenses: LanguageFeatureReleaseRoute("$releaseCodeLenses"),

		$releaseCompletionItems: LanguageFeatureReleaseRoute(
			"$releaseCompletionItems",
		),

		$releaseDocumentLinks: LanguageFeatureReleaseRoute(
			"$releaseDocumentLinks",
		),

		$releaseDocumentOnDropEdits: LanguageFeatureReleaseRoute(
			"$releaseDocumentOnDropEdits",
		),

		$releaseDocumentSemanticTokens: LanguageFeatureReleaseRoute(
			"$releaseDocumentSemanticTokens",
		),

		$releaseHover: LanguageFeatureReleaseRoute("$releaseHover"),

		$releaseInlayHints: LanguageFeatureReleaseRoute("$releaseInlayHints"),

		$releasePasteEdits: LanguageFeatureReleaseRoute("$releasePasteEdits"),

		$releaseSignatureHelp: LanguageFeatureReleaseRoute(
			"$releaseSignatureHelp",
		),

		$releaseTypeHierarchy: LanguageFeatureReleaseRoute(
			"$releaseTypeHierarchy",
		),

		$releaseWorkspaceSymbols: LanguageFeatureReleaseRoute(
			"$releaseWorkspaceSymbols",
		),
	};

export default LanguageFeatureLifecycleNotificationRoutes;
