/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/LanguageSecretNotificationRoutes.ts: LanguageSecretNotificationRoutes.
 *
 * @module Protocol/Reverse/Language/Route/LanguageSecretNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import AcceptLanguageIDsRoute from "../Function/AcceptLanguageIDsRoute.js";

import SyntaxHighlightingThemeChangedRoute from "../Function/SyntaxHighlightingThemeChangedRoute.js";

import SecretChangedRoute from "./SecretChangedRoute.js";

/** Reverse notifications for languages, syntax highlighting and secrets. */

const LanguageSecretNotificationRoutes: Record<string, ReverseRoute> = {

	$acceptLanguageIds: AcceptLanguageIDsRoute(),

	$acceptSyntaxHighlightingThemeChanged:
		SyntaxHighlightingThemeChangedRoute(),

	$onDidChangePassword: SecretChangedRoute(),

	ExtHostLanguages$acceptLanguageIds: AcceptLanguageIDsRoute(),

	ExtHostLanguages$acceptSyntaxHighlightingThemeChanged:
		SyntaxHighlightingThemeChangedRoute(),

	ExtHostSecretState$onDidChangePassword: SecretChangedRoute(),
};

export default LanguageSecretNotificationRoutes;
