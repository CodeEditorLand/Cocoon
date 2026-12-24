/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/ExtHostCallbackRequestRoutes.ts: ExtHostCallbackRequestRoutes.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/ExtHostCallbackRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackEditSessionIdentifierRoute from "../EditSession/Function/ExtHostCallbackEditSessionIdentifierRoute.js";

import ExtHostCallbackEditSessionMatchRoute from "../EditSession/Function/ExtHostCallbackEditSessionMatchRoute.js";

import ExtHostCallbackWillCreateEditSessionRoute from "../EditSession/Function/ExtHostCallbackWillCreateEditSessionRoute.js";

import ExtHostCallbackArgumentOf from "../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackArrayOf from "../Helper/Function/ExtHostCallbackArrayOf.js";

import ExtHostCallbackEditVisualizerRoute from "../Visualizer/Function/ExtHostCallbackEditVisualizerRoute.js";

import ExtHostCallbackProvideVisualizersRoute from "../Visualizer/Function/ExtHostCallbackProvideVisualizersRoute.js";

import ExtHostCallbackResolveVisualizerRoute from "../Visualizer/Function/ExtHostCallbackResolveVisualizerRoute.js";

import ExtHostCallbackVisualizerTreeRoute from "../Visualizer/Function/ExtHostCallbackVisualizerTreeRoute.js";

/** Reverse requests for the grouped ext-host callbacks. */

const ExtHostCallbackRequestRoutes: Record<string, ReverseRoute> = {
	ExtHostDebugService$editVisualizerTreeItem:
		ExtHostCallbackEditVisualizerRoute(),

	ExtHostDebugService$getVisualizerTreeItem:
		ExtHostCallbackVisualizerTreeRoute(
			"$getVisualizerTreeItem",

			"treeId",
		),

	ExtHostDebugService$getVisualizerTreeItemChildren:
		ExtHostCallbackVisualizerTreeRoute(
			"$getVisualizerTreeItemChildren",

			"treeId",
		),

	ExtHostDebugService$provideDebugVisualizers:
		ExtHostCallbackProvideVisualizersRoute(),

	ExtHostDebugService$resolveDebugVisualizer:
		ExtHostCallbackResolveVisualizerRoute(),

	ExtHostTunnelService$applyCandidateFilter: {
		Kind: "Request",

		Proxy: "$applyCandidateFilter",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = ExtHostCallbackArgumentOf(Payload, 0, "candidates");

			const Candidates = Array.isArray(Payload)
				? Payload
				: ExtHostCallbackArrayOf(Raw ?? Payload);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$applyCandidateFilter(Candidates);
		},

		Shape: "ExtHostTunnelService",
	},

	ExtHostTunnelService$providePortAttributes: {
		Kind: "Request",

		Proxy: "$providePortAttributes",

		Run: async (Payload: any, State: ReverseState) => {
			const Handles = ExtHostCallbackArrayOf(
				ExtHostCallbackArgumentOf(Payload, 0, "handles"),
			);

			const Ports = ExtHostCallbackArrayOf(
				ExtHostCallbackArgumentOf(Payload, 1, "ports"),
			);

			const Pid = ExtHostCallbackArgumentOf(Payload, 2, "pid");

			const CommandLine = ExtHostCallbackArgumentOf(
				Payload,

				3,

				"commandLine",
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$providePortAttributes(
				Handles,

				Ports,

				Pid,

				CommandLine,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTunnelService",
	},

	ExtHostWorkspace$getEditSessionIdentifier:
		ExtHostCallbackEditSessionIdentifierRoute(),

	ExtHostWorkspace$onWillCreateEditSessionIdentity:
		ExtHostCallbackWillCreateEditSessionRoute(),

	ExtHostWorkspace$provideEditSessionIdentityMatch:
		ExtHostCallbackEditSessionMatchRoute(),
};

export default ExtHostCallbackRequestRoutes;
