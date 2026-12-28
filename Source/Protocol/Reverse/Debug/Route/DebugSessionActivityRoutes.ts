/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Route/DebugSessionActivityRoutes.ts: DebugSessionActivityRoutes.
 *
 * @module Protocol/Reverse/Debug/Route/DebugSessionActivityRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DebugActiveSessionOf from "../Function/DebugActiveSessionOf.js";

import DebugCustomEventOf from "../Function/DebugCustomEventOf.js";

/** Appended debug-session notification routes. */

const DebugSessionActivityRoutes: Record<string, ReverseRoute> = {

	ExtHostDebug$onDidChangeActiveDebugSession: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionActiveChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugActiveSessionOf(
				Payload,

				"ExtHostDebug$onDidChangeActiveDebugSession",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionActiveChanged(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$onDidReceiveDebugSessionCustomEvent: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionCustomEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const { Event, Session } = DebugCustomEventOf(
				Payload,

				"ExtHostDebug$onDidReceiveDebugSessionCustomEvent",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionCustomEvent(Session, Event);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$acceptDebugSessionActiveChanged: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionActiveChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugActiveSessionOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionActiveChanged",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionActiveChanged(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$acceptDebugSessionCustomEvent: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionCustomEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const { Event, Session } = DebugCustomEventOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionCustomEvent",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionCustomEvent(Session, Event);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},
};

export default DebugSessionActivityRoutes;
