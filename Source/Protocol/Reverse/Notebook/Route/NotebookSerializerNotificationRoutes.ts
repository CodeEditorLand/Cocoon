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
			const EditorId = ProviderArgumentOf(Payload, 0, "editorId") ?? "";

			const RendererId =
				ProviderArgumentOf(Payload, 1, "rendererId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			const Renderers = ProxyOf(State, "ExtHostNotebookRenderers");

			await Renderers.$postRendererMessage(
				EditorId,

				RendererId,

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
