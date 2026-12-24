/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ProvidePromptFilesRoute.ts: ProvidePromptFilesRoute.
 *
 * @module Protocol/Reverse/Provider/Function/ProvidePromptFilesRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import ProviderArgumentOf from "./ProviderArgumentOf.js";

import ProviderHandleOf from "./ProviderHandleOf.js";

/** Builds the shared chat prompt-file pull route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$providePromptFiles",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"providePromptFiles",
			);

			const Type = ProviderArgumentOf(Payload, 1, "type") ?? "";

			const Context = ProviderArgumentOf(Payload, 2, "context") ?? {};

			const ChatAgents = ProxyOf(State, "ExtHostChatAgents2");

			return ChatAgents.$providePromptFiles(
				Handle,

				Type,

				Context,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostChatAgents2",
	};
};
