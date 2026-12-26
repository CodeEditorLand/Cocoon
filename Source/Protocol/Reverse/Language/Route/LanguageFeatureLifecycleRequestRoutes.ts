/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/LanguageFeatureLifecycleRequestRoutes.ts: LanguageFeatureLifecycleRequestRoutes.
 *
 * @module Protocol/Reverse/Language/Route/LanguageFeatureLifecycleRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import LanguageFeatureResolveRoute from "../Feature/Function/LanguageFeatureResolveRoute.js";

/** Resolve requests, keyed by the extHost method name. */

const LanguageFeatureLifecycleRequestRoutes: Record<string, ReverseRoute> = {

	$resolveCodeAction: LanguageFeatureResolveRoute("$resolveCodeAction"),

	$resolveCodeLens: LanguageFeatureResolveRoute("$resolveCodeLens"),

	$resolveCompletionItem: LanguageFeatureResolveRoute(
		"$resolveCompletionItem",
	),

	$resolveDocumentLink: LanguageFeatureResolveRoute("$resolveDocumentLink"),

	$resolveDropEdit: LanguageFeatureResolveRoute("$resolveDropEdit"),

	$resolveInlayHint: LanguageFeatureResolveRoute("$resolveInlayHint"),

	$resolvePasteEdit: LanguageFeatureResolveRoute("$resolvePasteEdit"),

	$resolveWorkspaceSymbol: LanguageFeatureResolveRoute(
		"$resolveWorkspaceSymbol",
	),
};

export default LanguageFeatureLifecycleRequestRoutes;
