/**
 * # Cocoon/Source/Protocol/Reverse/Search/Route/EmbeddingNotificationRoutes.ts: EmbeddingNotificationRoutes.
 *
 * @module Protocol/Reverse/Search/Route/EmbeddingNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import EmbeddingModelsOf from "../Function/EmbeddingModelsOf.js";

/** Embedding-model notification routes. */

const EmbeddingNotificationRoutes: Record<string, ReverseRoute> = {
	$acceptEmbeddingModels: {
		Kind: "Notification",

		Proxy: "$acceptEmbeddingModels",

		Run: async (Payload: any, State: ReverseState) => {
			const Embeddings = ProxyOf(State, "ExtHostEmbeddings");

			await Embeddings.$acceptEmbeddingModels(EmbeddingModelsOf(Payload));

			return undefined;
		},

		Shape: "ExtHostEmbeddings",
	},

	ExtHostEmbeddings$acceptEmbeddingModels: {
		Kind: "Notification",

		Proxy: "$acceptEmbeddingModels",

		Run: async (Payload: any, State: ReverseState) => {
			const Embeddings = ProxyOf(State, "ExtHostEmbeddings");

			await Embeddings.$acceptEmbeddingModels(EmbeddingModelsOf(Payload));

			return undefined;
		},

		Shape: "ExtHostEmbeddings",
	},
};

export default EmbeddingNotificationRoutes;
