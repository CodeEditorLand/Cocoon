/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Route/CommentsLfAuthCommentRequestRoutes.ts: CommentsLfAuthCommentRequestRoutes.
 *
 * @module Protocol/Reverse/Comments/Comment/Route/CommentsLfAuthCommentRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CommentsLfAuthCreateTemplateRoute from "../Function/CommentsLfAuthCreateTemplateRoute.js";

import CommentsLfAuthProvideCommentingRangesRoute from "../Function/CommentsLfAuthProvideCommentingRangesRoute.js";

import CommentsLfAuthSetActiveCommentRoute from "../Function/CommentsLfAuthSetActiveCommentRoute.js";

import CommentsLfAuthToggleReactionRoute from "../Function/CommentsLfAuthToggleReactionRoute.js";

import CommentsLfAuthUpdateTemplateRoute from "../Function/CommentsLfAuthUpdateTemplateRoute.js";

/** Comments reverse request routes. */

const CommentsLfAuthCommentRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostComments$createCommentThreadTemplate:
		CommentsLfAuthCreateTemplateRoute(),

	ExtHostComments$provideCommentingRanges:
		CommentsLfAuthProvideCommentingRangesRoute(),

	ExtHostComments$setActiveComment: CommentsLfAuthSetActiveCommentRoute(),

	ExtHostComments$toggleReaction: CommentsLfAuthToggleReactionRoute(),

	ExtHostComments$updateCommentThreadTemplate:
		CommentsLfAuthUpdateTemplateRoute(),
};

// Workbench `mainThreadComments.js` caller spellings and Sky aliases.

CommentsLfAuthCommentRequestRoutes["$provideCommentingRanges"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$provideCommentingRanges"
	]!;

CommentsLfAuthCommentRequestRoutes["$createCommentThreadTemplate"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$createCommentThreadTemplate"
	]!;

CommentsLfAuthCommentRequestRoutes["$updateCommentThreadTemplate"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$updateCommentThreadTemplate"
	]!;

CommentsLfAuthCommentRequestRoutes["$toggleReaction"] =
	CommentsLfAuthCommentRequestRoutes["ExtHostComments$toggleReaction"]!;

CommentsLfAuthCommentRequestRoutes["$setActiveComment"] =
	CommentsLfAuthCommentRequestRoutes["ExtHostComments$setActiveComment"]!;

CommentsLfAuthCommentRequestRoutes["comments.provideCommentingRanges"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$provideCommentingRanges"
	]!;

CommentsLfAuthCommentRequestRoutes["comments.createCommentThreadTemplate"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$createCommentThreadTemplate"
	]!;

CommentsLfAuthCommentRequestRoutes["comments.updateCommentThreadTemplate"] =
	CommentsLfAuthCommentRequestRoutes[
		"ExtHostComments$updateCommentThreadTemplate"
	]!;

CommentsLfAuthCommentRequestRoutes["comments.toggleReaction"] =
	CommentsLfAuthCommentRequestRoutes["ExtHostComments$toggleReaction"]!;

CommentsLfAuthCommentRequestRoutes["comments.setActiveComment"] =
	CommentsLfAuthCommentRequestRoutes["ExtHostComments$setActiveComment"]!;

export default CommentsLfAuthCommentRequestRoutes;
