/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Route/InsetNotificationRoutes.ts: InsetNotificationRoutes.
 *
 * @module Protocol/Reverse/Inset/Route/InsetNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import InsetDisposeRoute from "../Function/InsetDisposeRoute.js";

import InsetMessageRoute from "../Function/InsetMessageRoute.js";

import OnDidReceiveMessageRoute from "../Function/OnDidReceiveMessageRoute.js";

/** Editor-inset reverse notification routes. */

const InsetNotificationRoutes: Record<string, ReverseRoute> = {

	$onDidDispose: InsetDisposeRoute(),

	$onDidReceiveMessage: OnDidReceiveMessageRoute(),

	ExtHostEditorInsets$onDidDispose: InsetDisposeRoute(),

	ExtHostEditorInsets$onDidReceiveMessage: InsetMessageRoute(),

	"editorInsets.onDidDispose": InsetDisposeRoute(),

	"editorInsets.onDidReceiveMessage": InsetMessageRoute(),
};

export default InsetNotificationRoutes;
