/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ChatChangeRoute.ts: ChatChangeRoute.
 *
 * @module Protocol/Reverse/Provider/Function/ChatChangeRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one `ExtHostChatAgents2.$onDidChange*` cache-clearing notification. */

export default (Method: string): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (_Payload: any, State: ReverseState) => {
			const ChatAgents = ProxyOf(State, "ExtHostChatAgents2");

			await ChatAgents[Method]();

			return undefined;
		},

		Shape: "ExtHostChatAgents2",
	};
};
