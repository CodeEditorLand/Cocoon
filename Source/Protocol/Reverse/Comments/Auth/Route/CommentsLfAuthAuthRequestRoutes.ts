/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Route/CommentsLfAuthAuthRequestRoutes.ts: CommentsLfAuthAuthRequestRoutes.
 *
 * @module Protocol/Reverse/Comments/Auth/Route/CommentsLfAuthAuthRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CommentsLfAuthCreateSessionFromChallengesRoute from "../Function/CommentsLfAuthCreateSessionFromChallengesRoute.js";

import CommentsLfAuthCreateSessionRoute from "../Function/CommentsLfAuthCreateSessionRoute.js";

import CommentsLfAuthGetSessionsFromChallengesRoute from "../Function/CommentsLfAuthGetSessionsFromChallengesRoute.js";

import CommentsLfAuthGetSessionsRoute from "../Function/CommentsLfAuthGetSessionsRoute.js";

import CommentsLfAuthRegisterDynamicRoute from "../Function/CommentsLfAuthRegisterDynamicRoute.js";

import CommentsLfAuthRegisterXaaRoute from "../Function/CommentsLfAuthRegisterXaaRoute.js";

import CommentsLfAuthRemoveSessionRoute from "../Function/CommentsLfAuthRemoveSessionRoute.js";

/** Auth reverse request routes. */

const CommentsLfAuthAuthRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostAuthentication$createSession: CommentsLfAuthCreateSessionRoute(),

	ExtHostAuthentication$createSessionFromChallenges:
		CommentsLfAuthCreateSessionFromChallengesRoute(),

	ExtHostAuthentication$getSessions: CommentsLfAuthGetSessionsRoute(),

	ExtHostAuthentication$getSessionsFromChallenges:
		CommentsLfAuthGetSessionsFromChallengesRoute(),

	ExtHostAuthentication$registerDynamicAuthProvider:
		CommentsLfAuthRegisterDynamicRoute(),

	ExtHostAuthentication$registerXaaAuthProvider:
		CommentsLfAuthRegisterXaaRoute(),

	ExtHostAuthentication$removeSession: CommentsLfAuthRemoveSessionRoute(),
};

// Workbench `mainThreadAuthentication.js` caller spellings.

CommentsLfAuthAuthRequestRoutes["$getSessions"] =
	CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$getSessions"]!;

CommentsLfAuthAuthRequestRoutes["$createSession"] =
	CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$createSession"]!;

CommentsLfAuthAuthRequestRoutes["$removeSession"] =
	CommentsLfAuthAuthRequestRoutes["ExtHostAuthentication$removeSession"]!;

CommentsLfAuthAuthRequestRoutes["$getSessionsFromChallenges"] =
	CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$getSessionsFromChallenges"
	]!;

CommentsLfAuthAuthRequestRoutes["$createSessionFromChallenges"] =
	CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$createSessionFromChallenges"
	]!;

CommentsLfAuthAuthRequestRoutes["$registerDynamicAuthProvider"] =
	CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$registerDynamicAuthProvider"
	]!;

CommentsLfAuthAuthRequestRoutes["$registerXaaAuthProvider"] =
	CommentsLfAuthAuthRequestRoutes[
		"ExtHostAuthentication$registerXaaAuthProvider"
	]!;

export default CommentsLfAuthAuthRequestRoutes;
