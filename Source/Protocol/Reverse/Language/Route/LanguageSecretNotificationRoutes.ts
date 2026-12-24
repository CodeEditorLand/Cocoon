/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/LanguageSecretNotificationRoutes.ts: LanguageSecretNotificationRoutes.
 *
 * @module Protocol/Reverse/Language/Route/LanguageSecretNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import AcceptLanguageIdsRoute from "../Function/AcceptLanguageIdsRoute.js";

import SyntaxHighlightingThemeChangedRoute from "../Function/SyntaxHighlightingThemeChangedRoute.js";

import SecretChangedRoute from "./SecretChangedRoute.js";

/** Reverse notifications for languages, syntax highlighting and secrets. */

const LanguageSecretNotificationRoutes: Record<string, ReverseRoute> = {
	$acceptLanguageIds: AcceptLanguageIdsRoute(),

	$acceptSyntaxHighlightingThemeChanged:
		SyntaxHighlightingThemeChangedRoute(),

	$onDidChangePassword: SecretChangedRoute(),

	ExtHostLanguages$acceptLanguageIds: AcceptLanguageIdsRoute(),

	ExtHostLanguages$acceptSyntaxHighlightingThemeChanged:
		SyntaxHighlightingThemeChangedRoute(),

	ExtHostSecretState$onDidChangePassword: SecretChangedRoute(),
};

export default LanguageSecretNotificationRoutes;
