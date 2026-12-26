/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Route/CustomEditorRequestRoutes.ts: CustomEditorRequestRoutes.
 *
 * @module Protocol/Reverse/CustomEditor/Route/CustomEditorRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import CustomEditorCreateDocumentArgumentsOf from "../Arguments/Function/CustomEditorCreateDocumentArgumentsOf.js";

import CustomEditorEditStateOf from "../Arguments/Function/CustomEditorEditStateOf.js";

import CustomEditorArgumentOf from "../Function/CustomEditorArgumentOf.js";

import CustomEditorDocumentOf from "../Function/CustomEditorDocumentOf.js";

import CustomEditorHandleOf from "../Function/CustomEditorHandleOf.js";

import CustomEditorPanelInitDataOf from "../Function/CustomEditorPanelInitDataOf.js";

import CustomEditorPositionOf from "../Function/CustomEditorPositionOf.js";

import CustomEditorResourceOf from "../Function/CustomEditorResourceOf.js";

import CustomEditorViewTypeOf from "../Function/CustomEditorViewTypeOf.js";

/** Builds the custom-editor request routes. */

export default (): Record<string, ReverseRoute> => {

	return {
		ExtHostCustomEditors$backup: {
			Kind: "Request",

			Proxy: "$backup",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$backup",
				);

				return ProxyOf(State, "ExtHostCustomEditors").$backup(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$createCustomDocument: {
			Kind: "Request",

			Proxy: "$createCustomDocument",

			Run: async (Payload: any, State: ReverseState) => {
				const { BackupID, Resource, UntitledDocumentData, ViewType } =
					CustomEditorCreateDocumentArgumentsOf(
						Payload,

						"ExtHostCustomEditors$createCustomDocument",
					);

				return ProxyOf(
					State,

					"ExtHostCustomEditors",
				).$createCustomDocument(
					Resource,

					ViewType,

					BackupID,

					UntitledDocumentData,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$onSave: {
			Kind: "Request",

			Proxy: "$onSave",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$onSave",
				);

				return ProxyOf(State, "ExtHostCustomEditors").$onSave(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$onSaveAs: {
			Kind: "Request",

			Proxy: "$onSaveAs",

			Run: async (Payload: any, State: ReverseState) => {
				const Method = "ExtHostCustomEditors$onSaveAs";

				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					Method,
				);

				const Target = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 2, "targetResource") ??
						CustomEditorArgumentOf(Payload, 2, "target"),

					Method,
				);

				return ProxyOf(State, "ExtHostCustomEditors").$onSaveAs(
					Resource,

					ViewType,

					Target,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$redo: {
			Kind: "Request",

			Proxy: "$redo",

			Run: async (Payload: any, State: ReverseState) => {
				const { EditID, IsDirty, Resource, ViewType } =
					CustomEditorEditStateOf(
						Payload,

						"ExtHostCustomEditors$redo",
					);

				return ProxyOf(State, "ExtHostCustomEditors").$redo(
					Resource,

					ViewType,

					EditID,

					IsDirty,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$resolveCustomEditorInlineDiff: {
			Kind: "Request",

			Proxy: "$resolveCustomEditorInlineDiff",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostCustomEditors$resolveCustomEditorInlineDiff";

				const Original = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 0, "originalResource") ??
						CustomEditorArgumentOf(Payload, 0, "original"),

					Method,
				);

				const Modified = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "modifiedResource") ??
						CustomEditorArgumentOf(Payload, 1, "modified"),

					Method,
				);

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 2, "handle"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 3, "viewType"),

					Method,
				);

				const InitData = CustomEditorPanelInitDataOf(
					CustomEditorArgumentOf(Payload, 4, "initData"),
				);

				const Position = CustomEditorPositionOf(
					CustomEditorArgumentOf(Payload, 5, "position"),
				);

				return ProxyOf(
					State,

					"ExtHostCustomEditors",
				).$resolveCustomEditorInlineDiff(
					Original,

					Modified,

					Handle,

					ViewType,

					InitData,

					Position,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$resolveCustomEditorOutline: {
			Kind: "Request",

			Proxy: "$resolveCustomEditorOutline",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostCustomEditors$resolveCustomEditorOutline";

				const Handle = CustomEditorHandleOf(
					CustomEditorArgumentOf(Payload, 0, "handle"),

					Method,
				);

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 1, "viewType"),

					Method,
				);

				const Resource = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 2, "resource") ??
						CustomEditorArgumentOf(Payload, 2, "uri"),

					Method,
				);

				return ProxyOf(
					State,

					"ExtHostCustomEditors",
				).$resolveCustomEditorOutline(
					Handle,

					ViewType,

					Resource,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$resolveCustomEditorSideBySideDiff: {
			Kind: "Request",

			Proxy: "$resolveCustomEditorSideBySideDiff",

			Run: async (Payload: any, State: ReverseState) => {
				const Method =
					"ExtHostCustomEditors$resolveCustomEditorSideBySideDiff";

				const Original = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 0, "originalResource") ??
						CustomEditorArgumentOf(Payload, 0, "original"),

					Method,
				);

				const Modified = CustomEditorResourceOf(
					CustomEditorArgumentOf(Payload, 1, "modifiedResource") ??
						CustomEditorArgumentOf(Payload, 1, "modified"),

					Method,
				);

				const WebviewHandlesRaw = CustomEditorArgumentOf(
					Payload,

					2,

					"webviewHandles",
				);

				const WebviewHandles =
					WebviewHandlesRaw &&
					typeof WebviewHandlesRaw === "object" &&
					!Array.isArray(WebviewHandlesRaw)

						? WebviewHandlesRaw
						: {};

				const ViewType = CustomEditorViewTypeOf(
					CustomEditorArgumentOf(Payload, 3, "viewType"),

					Method,
				);

				const InitDataRaw = CustomEditorArgumentOf(
					Payload,

					4,

					"initData",
				);

				const InitData = {
					modified: CustomEditorPanelInitDataOf(
						InitDataRaw?.modified ?? InitDataRaw,
					),

					original: CustomEditorPanelInitDataOf(
						InitDataRaw?.original ?? InitDataRaw,
					),
				};

				const Position = CustomEditorPositionOf(
					CustomEditorArgumentOf(Payload, 5, "position"),
				);

				return ProxyOf(
					State,

					"ExtHostCustomEditors",
				).$resolveCustomEditorSideBySideDiff(
					Original,

					Modified,

					WebviewHandles,

					ViewType,

					InitData,

					Position,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$revert: {
			Kind: "Request",

			Proxy: "$revert",

			Run: async (Payload: any, State: ReverseState) => {
				const { Resource, ViewType } = CustomEditorDocumentOf(
					Payload,

					"ExtHostCustomEditors$revert",
				);

				return ProxyOf(State, "ExtHostCustomEditors").$revert(
					Resource,

					ViewType,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostCustomEditors",
		},

		ExtHostCustomEditors$undo: {
			Kind: "Request",

			Proxy: "$undo",

			Run: async (Payload: any, State: ReverseState) => {
				const { EditID, IsDirty, Resource, ViewType } =
					CustomEditorEditStateOf(
						Payload,

						"ExtHostCustomEditors$undo",
					);

				return ProxyOf(State, "ExtHostCustomEditors").$undo(
					Resource,

					ViewType,

					EditID,

					IsDirty,
				);
			},

			Shape: "ExtHostCustomEditors",
		},
	};
};
