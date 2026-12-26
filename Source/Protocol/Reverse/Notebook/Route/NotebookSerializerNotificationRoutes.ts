/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Route/NotebookSerializerNotificationRoutes.ts: NotebookSerializerNotificationRoutes.
 *
 * @module Protocol/Reverse/Notebook/Route/NotebookSerializerNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ProviderArgumentOf from "../../Provider/Function/ProviderArgumentOf.js";

const NotebookSerializerNotificationRoutes: Record<string, ReverseRoute> = {

	ExtHostNotebookRenderers$postRendererMessage: {
		Kind: "Notification",

		Proxy: "$postRendererMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const EditorID = ProviderArgumentOf(Payload, 0, "editorId") ?? "";

			const RendererID =
				ProviderArgumentOf(Payload, 1, "rendererId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			await ProxyOf(
				State,

				"ExtHostNotebookRenderers",
			).$postRendererMessage(
				EditorID,

				RendererID,

				Message,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookRenderers",
	},
};

NotebookSerializerNotificationRoutes["$postRendererMessage"] =
	NotebookSerializerNotificationRoutes[
		"ExtHostNotebookRenderers$postRendererMessage"
	]!;

NotebookSerializerNotificationRoutes["notebook.postRendererMessage"] =
	NotebookSerializerNotificationRoutes[
		"ExtHostNotebookRenderers$postRendererMessage"
	]!;

export default NotebookSerializerNotificationRoutes;
