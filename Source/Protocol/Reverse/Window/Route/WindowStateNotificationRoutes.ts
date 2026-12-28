/**
 * # Cocoon/Source/Protocol/Reverse/Window/Route/WindowStateNotificationRoutes.ts: WindowStateNotificationRoutes.
 *
 * @module Protocol/Reverse/Window/Route/WindowStateNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import WindowFlagOf from "../Function/WindowFlagOf.js";

/** Window focus/active notification routes. */

const WindowStateNotificationRoutes: Record<string, ReverseRoute> = {

	$onDidChangeWindowActive: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowActive",

		(Payload: any) => [WindowFlagOf(Payload, "active")],
	),

	$onDidChangeWindowFocus: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowFocus",

		(Payload: any) => [WindowFlagOf(Payload, "focused")],
	),

	ExtHostWindow$onDidChangeWindowActive: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowActive",

		(Payload: any) => [WindowFlagOf(Payload, "active")],
	),

	ExtHostWindow$onDidChangeWindowFocus: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeWindowFocus",

		(Payload: any) => [WindowFlagOf(Payload, "focused")],
	),
};

export default WindowStateNotificationRoutes;
