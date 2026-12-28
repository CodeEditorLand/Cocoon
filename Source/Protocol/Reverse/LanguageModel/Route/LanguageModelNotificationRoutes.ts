/**
 * # Cocoon/Source/Protocol/Reverse/LanguageModel/Route/LanguageModelNotificationRoutes.ts: LanguageModelNotificationRoutes.
 *
 * @module Protocol/Reverse/LanguageModel/Route/LanguageModelNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CreateGeneratedRoutes from "../../Core/Dispatch/Function/CreateGeneratedRoutes.js";

import LanguageModelAccessEntryOf from "../Function/LanguageModelAccessEntryOf.js";

import LanguageModelAccessListOf from "../Function/LanguageModelAccessListOf.js";

/** Language-model notification routes (model list, access list, tool list). */

const LanguageModelNotificationRoutes: Record<string, ReverseRoute> = {
	...CreateGeneratedRoutes("Notification", [
		"ExtHostChatProvider$onChatModelsChange",
	]),

	ExtHostChatProvider$updateModelAccesslist: {
		Kind: "Notification",

		Proxy: "$updateModelAccesslist",

		Run: async (Payload: any, State: ReverseState) => {
			const Entries = LanguageModelAccessListOf(Payload).map(
				LanguageModelAccessEntryOf,
			);

			await ProxyOf(State, "ExtHostChatProvider").$updateModelAccesslist(
				Entries,
			);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostLanguageModelTools$onDidChangeTools: {
		Kind: "Notification",

		Proxy: "$onDidChangeTools",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolsRaw = Array.isArray(Payload)

				? Payload.length === 1 && Array.isArray(Payload[0])

					? Payload[0]
					: Payload
				: (Payload?.tools ?? Payload?.value);

			const Tools = Array.isArray(ToolsRaw) ? ToolsRaw : [];

			await ProxyOf(
				State,

				"ExtHostLanguageModelTools",
			).$onDidChangeTools(Tools);

			return undefined;
		},

		Shape: "ExtHostLanguageModelTools",
	},
};

export default LanguageModelNotificationRoutes;
