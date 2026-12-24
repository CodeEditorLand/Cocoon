/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Route/CustomEditorNotificationRoutes.ts: CustomEditorNotificationRoutes.
 *
 * @module Protocol/Reverse/CustomEditor/Route/CustomEditorNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import CustomEditorResolveArgumentsOf from "../Arguments/Function/CustomEditorResolveArgumentsOf.js";

import CustomEditorArgumentOf from "../Function/CustomEditorArgumentOf.js";

import CustomEditorDocumentOf from "../Function/CustomEditorDocumentOf.js";

import CustomEditorHandleOf from "../Function/CustomEditorHandleOf.js";

import CustomEditorResourceOf from "../Function/CustomEditorResourceOf.js";

import CustomEditorViewTypeOf from "../Function/CustomEditorViewTypeOf.js";

/** Builds the custom-editor notification routes. */

export default (): Record<string, ReverseRoute> => {
	return {
		ExtHostCustomEditors$disposeCustomDocument: {
			Kind: "Notification",

			Proxy: "$disposeCustomDocument",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$disposeCustomDocument",
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$disposeCustomDocument(
					Resource,

					ViewType,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$disposeEdits: {
			Kind: "Notification",

			Proxy: "$disposeEdits",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$disposeEdits",
				);

				const EditIdsRaw = CustomEditorArgumentOf(
					Payload,

					2,

					"editIds",
				);

				const EditIds = Array.isArray(EditIdsRaw) ? EditIdsRaw : [];

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$disposeEdits(
					Resource,

					ViewType,

					EditIds,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$onMoveCustomEditor: {
			Kind: "Notification",

			Proxy: "$onMoveCustomEditor",

			Run: async (Payload: any, State: ReverseState) => {
				const Method = "ExtHostCustomEditors$onMoveCustomEditor";

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 0, "handle"),

					Method,
				);

				const NewResource = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "newResource") ??
						CustomEditorArgumentOf(Payload, 1, "resource"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 2, "viewType"),

					Method,
				);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$onMoveCustomEditor(
					Handle,

					NewResource,

					ViewType,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$resolveCustomEditor: {
			Kind: "Notification",

			Proxy: "$resolveCustomEditor",

			Run: async (Payload: any, State: ReverseState) => {
				const { Handle, InitData, Position, Resource, ViewType } =
					CustomEditorResolveArgumentsOf(
						Payload,

						"ExtHostCustomEditors$resolveCustomEditor",
					);

				const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

				await CustomEditors.$resolveCustomEditor(
					Resource,

					Handle,

					ViewType,

					InitData,

					Position,

					CancellationTokenStub,
				);

				return undefined;
			},

			Shape: "ExtHostCustomEditors",
		},
	};
};
