/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/ExtHostCallbackNotificationRoutes.ts: ExtHostCallbackNotificationRoutes.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/ExtHostCallbackNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import ExtHostCallbackArgumentOf from "../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackArrayOf from "../Helper/Function/ExtHostCallbackArrayOf.js";

import ExtHostCallbackTabDTOOf from "../Helper/Function/ExtHostCallbackTabDTOOf.js";

import ExtHostCallbackTextOf from "../Helper/Function/ExtHostCallbackTextOf.js";

import ExtHostCallbackVisualizerNotificationRoute from "../Visualizer/Function/ExtHostCallbackVisualizerNotificationRoute.js";

import ExtHostCallbackAcceptValueRoute from "./Function/ExtHostCallbackAcceptValueRoute.js";

import ExtHostCallbackBrowserTabRoute from "./Function/ExtHostCallbackBrowserTabRoute.js";

import ExtHostCallbackCandidateFinderRoute from "./Function/ExtHostCallbackCandidateFinderRoute.js";

import ExtHostCallbackCDPRoute from "./Function/ExtHostCallbackCDPRoute.js";

import ExtHostCallbackCloseTunnelRoute from "./Function/ExtHostCallbackCloseTunnelRoute.js";

import ExtHostCallbackInitializeTelemetryRoute from "./Function/ExtHostCallbackInitializeTelemetryRoute.js";

import ExtHostCallbackTelemetryLevelRoute from "./Function/ExtHostCallbackTelemetryLevelRoute.js";

import ExtHostCallbackTunnelsChangedRoute from "./Function/ExtHostCallbackTunnelsChangedRoute.js";

/** Reverse notifications for the grouped ext-host callbacks. */

const ExtHostCallbackNotificationRoutes: Record<string, ReverseRoute> = {

	$acceptValue: ExtHostCallbackAcceptValueRoute(),

	$closeTunnel: ExtHostCallbackCloseTunnelRoute(),

	$initializeTelemetryLevel: ExtHostCallbackInitializeTelemetryRoute(),

	$onDidChangeTelemetryLevel: ExtHostCallbackTelemetryLevelRoute(),

	$onDidTunnelsChange: ExtHostCallbackTunnelsChangedRoute(),

	$registerCandidateFinder: ExtHostCallbackCandidateFinderRoute(),

	ExtHostBrowsers$onCDPSessionClosed: ExtHostCallbackCDPRoute(
		"$onCDPSessionClosed",
	),

	ExtHostBrowsers$onCDPSessionMessage: ExtHostCallbackCDPRoute(
		"$onCDPSessionMessage",
	),

	ExtHostBrowsers$onDidChangeActiveBrowserTab: ExtHostCallbackBrowserTabRoute(
		"$onDidChangeActiveBrowserTab",

		(Payload: any) => {
			const Raw =
				ExtHostCallbackArgumentOf(Payload, 0, "browserId") ??
				ExtHostCallbackArgumentOf(Payload, 0, "id") ??
				(Array.isArray(Payload) ? Payload[0] : Payload);

			if (Raw === null || Raw === undefined || Raw === "") {
				return undefined;
			}

			return ExtHostCallbackTextOf(Raw);
		},
	),

	ExtHostBrowsers$onDidChangeBrowserTabState: ExtHostCallbackBrowserTabRoute(
		"$onDidChangeBrowserTabState",

		(Payload: any) => ExtHostCallbackTabDTOOf(Payload),
	),

	ExtHostBrowsers$onDidCloseBrowserTab: ExtHostCallbackBrowserTabRoute(
		"$onDidCloseBrowserTab",

		(Payload: any) =>
			ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 0, "browserId") ??
					ExtHostCallbackArgumentOf(Payload, 0, "id") ??
					(Array.isArray(Payload) ? Payload[0] : Payload),
			),
	),

	ExtHostBrowsers$onDidOpenBrowserTab: ExtHostCallbackBrowserTabRoute(
		"$onDidOpenBrowserTab",

		(Payload: any) => ExtHostCallbackTabDTOOf(Payload),
	),

	ExtHostDebugService$disposeDebugVisualizers:
		ExtHostCallbackVisualizerNotificationRoute(
			"$disposeDebugVisualizers",

			(Payload: any) =>
				ExtHostCallbackArrayOf(
					ExtHostCallbackArgumentOf(Payload, 0, "ids"),
				),
		),

	ExtHostDebugService$disposeVisualizedTree:
		ExtHostCallbackVisualizerNotificationRoute(
			"$disposeVisualizedTree",

			(Payload: any) => ExtHostCallbackArgumentOf(Payload, 0, "element"),
		),

	ExtHostDebugService$executeDebugVisualizerCommand:
		ExtHostCallbackVisualizerNotificationRoute(
			"$executeDebugVisualizerCommand",

			(Payload: any) => ExtHostCallbackArgumentOf(Payload, 0, "id"),
		),

	ExtHostStorage$acceptValue: ExtHostCallbackAcceptValueRoute(),

	ExtHostTelemetry$initializeTelemetryLevel:
		ExtHostCallbackInitializeTelemetryRoute(),

	ExtHostTelemetry$onDidChangeTelemetryLevel:
		ExtHostCallbackTelemetryLevelRoute(),

	ExtHostTunnelService$closeTunnel: ExtHostCallbackCloseTunnelRoute(),

	ExtHostTunnelService$onDidTunnelsChange:
		ExtHostCallbackTunnelsChangedRoute(),

	ExtHostTunnelService$registerCandidateFinder:
		ExtHostCallbackCandidateFinderRoute(),
};

export default ExtHostCallbackNotificationRoutes;
