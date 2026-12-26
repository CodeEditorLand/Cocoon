/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackNotificationRoutes.ts: LowFrequencyCallbackNotificationRoutes.
 *
 * @module Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import ActiveWindowHandleOf from "../Function/ActiveWindowHandleOf.js";

import FolderLocationsOf from "../Function/FolderLocationsOf.js";

import LowFrequencyArgumentOf from "../Function/LowFrequencyArgumentOf.js";

import StaticEntriesOf from "../Function/StaticEntriesOf.js";

import TextSearchResultOf from "../Function/TextSearchResultOf.js";

import VisibleChannelOf from "../Function/VisibleChannelOf.js";

/** Low-frequency ext-host notification routes. */

const LowFrequencyCallbackNotificationRoutes: Record<string, ReverseRoute> = {

	$acceptStaticEntries: CallRoute(
		"Notification",

		"ExtHostStatusBar",

		"$acceptStaticEntries",

		(Payload: any) => [StaticEntriesOf(Payload)],
	),

	$acceptWorkspaceFolderLocations: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$acceptWorkspaceFolderLocations",

		(Payload: any) => [FolderLocationsOf(Payload)],
	),

	$handleTextSearchResult: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$handleTextSearchResult",

		(Payload: any) => TextSearchResultOf(Payload),
	),

	$onDidChangeActiveNativeWindowHandle: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeActiveNativeWindowHandle",

		(Payload: any) => [ActiveWindowHandleOf(Payload)],
	),

	$onDidEndTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	$onDidStartTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	$onMissingCsp: CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMissingCsp",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "handle") ??
				LowFrequencyArgumentOf(Payload, 0, "webviewHandle"),

			LowFrequencyArgumentOf(Payload, 1, "extensionId") ??
				LowFrequencyArgumentOf(Payload, 1, "extension"),
		],
	),

	$setVisibleChannel: CallRoute(
		"Notification",

		"ExtHostOutputService",

		"$setVisibleChannel",

		(Payload: any) => [VisibleChannelOf(Payload)],
	),

	ExtHostOutputService$setVisibleChannel: CallRoute(
		"Notification",

		"ExtHostOutputService",

		"$setVisibleChannel",

		(Payload: any) => [VisibleChannelOf(Payload)],
	),

	ExtHostStatusBar$acceptStaticEntries: CallRoute(
		"Notification",

		"ExtHostStatusBar",

		"$acceptStaticEntries",

		(Payload: any) => [StaticEntriesOf(Payload)],
	),

	ExtHostTask$onDidEndTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	ExtHostTask$onDidStartTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	ExtHostTaskService$onDidEndTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidEndTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	ExtHostTaskService$onDidStartTaskProblemMatchers: CallRoute(
		"Notification",

		"ExtHostTask",

		"$onDidStartTaskProblemMatchers",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "status") ??
				(Array.isArray(Payload) ? Payload[0] : Payload),
		],
	),

	ExtHostWebviews$onMissingCsp: CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMissingCsp",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "handle") ??
				LowFrequencyArgumentOf(Payload, 0, "webviewHandle"),

			LowFrequencyArgumentOf(Payload, 1, "extensionId") ??
				LowFrequencyArgumentOf(Payload, 1, "extension"),
		],
	),

	ExtHostWindow$onDidChangeActiveNativeWindowHandle: CallRoute(
		"Notification",

		"ExtHostWindow",

		"$onDidChangeActiveNativeWindowHandle",

		(Payload: any) => [ActiveWindowHandleOf(Payload)],
	),

	ExtHostWorkspace$acceptWorkspaceFolderLocations: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$acceptWorkspaceFolderLocations",

		(Payload: any) => [FolderLocationsOf(Payload)],
	),

	ExtHostWorkspace$handleTextSearchResult: CallRoute(
		"Notification",

		"ExtHostWorkspace",

		"$handleTextSearchResult",

		(Payload: any) => TextSearchResultOf(Payload),
	),
};

export default LowFrequencyCallbackNotificationRoutes;
