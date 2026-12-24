/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Route/ProviderNotificationRoutes.ts: ProviderNotificationRoutes.
 *
 * @module Protocol/Reverse/Provider/Route/ProviderNotificationRoutes
 */

import { NormalizeUri } from "../../../InitData.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import NotebookDeltaRoute from "../../Notebook/Route/NotebookDeltaRoute.js";

import ChatChangeRoute from "../Function/ChatChangeRoute.js";

import ProviderArgumentOf from "../Function/ProviderArgumentOf.js";

import ProviderArrayOf from "../Function/ProviderArrayOf.js";

import ProviderHandleOf from "../Function/ProviderHandleOf.js";

/** Reverse notifications for chat change, LM stream and notebook acceptance. */

const ProviderNotificationRoutes: Record<string, ReverseRoute> = {
	$acceptDocumentAndEditorsDelta: NotebookDeltaRoute(),

	$acceptKernelMessageFromRenderer: {
		Kind: "Notification",

		Proxy: "$acceptKernelMessageFromRenderer",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"$acceptKernelMessageFromRenderer",
			);

			const EditorId = ProviderArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptKernelMessageFromRenderer(
				Handle,

				EditorId,

				Message,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},

	$acceptNotebookAssociation: {
		Kind: "Notification",

		Proxy: "$acceptNotebookAssociation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"$acceptNotebookAssociation",
			);

			const UriRaw = ProviderArgumentOf(Payload, 1, "uri");

			const Value = ProviderArgumentOf(Payload, 2, "value") ?? false;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptNotebookAssociation(
				Handle,

				NormalizeUri(UriRaw),

				Value,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},

	ExtHostChatAgents2$onDidChangeCustomAgents: ChatChangeRoute(
		"$onDidChangeCustomAgents",
	),

	ExtHostChatAgents2$onDidChangeHooks: ChatChangeRoute("$onDidChangeHooks"),

	ExtHostChatAgents2$onDidChangeInstructions: ChatChangeRoute(
		"$onDidChangeInstructions",
	),

	ExtHostChatAgents2$onDidChangePlugins: ChatChangeRoute(
		"$onDidChangePlugins",
	),

	ExtHostChatAgents2$onDidChangeSkills: ChatChangeRoute("$onDidChangeSkills"),

	ExtHostChatAgents2$onDidChangeSlashCommands: ChatChangeRoute(
		"$onDidChangeSlashCommands",
	),

	ExtHostChatProvider$acceptResponseDone: {
		Kind: "Notification",

		Proxy: "$acceptResponseDone",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const Error = ProviderArgumentOf(Payload, 1, "error");

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$acceptResponseDone(
				RequestId,

				Error ?? undefined,
			);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$acceptResponsePart: {
		Kind: "Notification",

		Proxy: "$acceptResponsePart",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChunkRaw = ProviderArgumentOf(Payload, 1, "chunk");

			const Chunk =
				ChunkRaw && typeof ChunkRaw === "object" && "value" in ChunkRaw
					? ChunkRaw
					: { value: ProviderArrayOf(ChunkRaw) };

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$acceptResponsePart(RequestId, Chunk);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$cancelLanguageModelChatRequest: {
		Kind: "Notification",

		Proxy: "$cancelLanguageModelChatRequest",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			ChatProvider.$cancelLanguageModelChatRequest(RequestId);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostNotebook$acceptDocumentAndEditorsDelta: NotebookDeltaRoute(),

	ExtHostNotebookDocuments$acceptDirtyStateChanged: {
		Kind: "Notification",

		Proxy: "$acceptDirtyStateChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = ProviderArgumentOf(Payload, 0, "uri");

			const IsDirty = ProviderArgumentOf(Payload, 1, "isDirty") ?? false;

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptDirtyStateChanged(NormalizeUri(UriRaw), IsDirty);

			return undefined;
		},

		Shape: "ExtHostNotebookDocuments",
	},

	ExtHostNotebookDocuments$acceptModelChanged: {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = ProviderArgumentOf(Payload, 0, "uri");

			const EventRaw = ProviderArgumentOf(Payload, 1, "event") ?? {};

			const Event =
				EventRaw && typeof EventRaw === "object" && "value" in EventRaw
					? EventRaw
					: { value: EventRaw };

			const IsDirty = ProviderArgumentOf(Payload, 2, "isDirty") ?? false;

			const NewMetadata = ProviderArgumentOf(Payload, 3, "newMetadata");

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptModelChanged(
				NormalizeUri(UriRaw),

				Event,

				IsDirty,

				NewMetadata,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookDocuments",
	},

	ExtHostNotebookDocuments$acceptModelSaved: {
		Kind: "Notification",

		Proxy: "$acceptModelSaved",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = ProviderArgumentOf(Payload, 0, "uri");

			const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

			Documents.$acceptModelSaved(NormalizeUri(UriRaw));

			return undefined;
		},

		Shape: "ExtHostNotebookDocuments",
	},

	ExtHostNotebookEditors$acceptEditorPropertiesChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = ProviderArgumentOf(Payload, 0, "id") ?? "";

			const Data = ProviderArgumentOf(Payload, 1, "data") ?? {};

			const Editors = ProxyOf(State, "ExtHostNotebookEditors");

			Editors.$acceptEditorPropertiesChanged(Id, Data);

			return undefined;
		},

		Shape: "ExtHostNotebookEditors",
	},

	ExtHostNotebookEditors$acceptEditorViewColumns: {
		Kind: "Notification",

		Proxy: "$acceptEditorViewColumns",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.data ?? Payload ?? {});

			const Editors = ProxyOf(State, "ExtHostNotebookEditors");

			Editors.$acceptEditorViewColumns(Data);

			return undefined;
		},

		Shape: "ExtHostNotebookEditors",
	},

	ExtHostNotebookKernels$acceptKernelMessageFromRenderer: {
		Kind: "Notification",

		Proxy: "$acceptKernelMessageFromRenderer",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$acceptKernelMessageFromRenderer",
			);

			const EditorId = ProviderArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptKernelMessageFromRenderer(
				Handle,

				EditorId,

				Message,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},

	ExtHostNotebookKernels$acceptNotebookAssociation: {
		Kind: "Notification",

		Proxy: "$acceptNotebookAssociation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$acceptNotebookAssociation",
			);

			const UriRaw = ProviderArgumentOf(Payload, 1, "uri");

			const Value = ProviderArgumentOf(Payload, 2, "value") ?? false;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			Kernels.$acceptNotebookAssociation(
				Handle,

				NormalizeUri(UriRaw),

				Value,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},
};

export default ProviderNotificationRoutes;
