/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Route/CommentsLfAuthCommentNotificationRoutes.ts: CommentsLfAuthCommentNotificationRoutes.
 *
 * @module Protocol/Reverse/Comments/Comment/Route/CommentsLfAuthCommentNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CommentsLfAuthDeleteThreadRoute from "../Function/CommentsLfAuthDeleteThreadRoute.js";

/** Comments reverse notification routes. */

const CommentsLfAuthCommentNotificationRoutes: Record<string, ReverseRoute> = {

	ExtHostComments$deleteCommentThread: CommentsLfAuthDeleteThreadRoute(),
};

CommentsLfAuthCommentNotificationRoutes["$deleteCommentThread"] =
	CommentsLfAuthCommentNotificationRoutes[
		"ExtHostComments$deleteCommentThread"
	]!;

CommentsLfAuthCommentNotificationRoutes["comments.deleteCommentThread"] =
	CommentsLfAuthCommentNotificationRoutes[
		"ExtHostComments$deleteCommentThread"
	]!;

export default CommentsLfAuthCommentNotificationRoutes;
