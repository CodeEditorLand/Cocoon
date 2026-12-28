/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Route/ProviderNotificationRoutes.ts: ProviderNotificationRoutes.
 *
 * @module Protocol/Reverse/Provider/Route/ProviderNotificationRoutes
 */

import { NormalizeURI } from "../../../InitData.js";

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

			const EditorID = ProviderArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			ProxyOf(
				State,

				"ExtHostNotebookKernels",
			).$acceptKernelMessageFromRenderer(
				Handle,

				EditorID,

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

			const URIRaw = ProviderArgumentOf(Payload, 1, "uri");

			const Value = ProviderArgumentOf(Payload, 2, "value") ?? false;

			ProxyOf(State, "ExtHostNotebookKernels").$acceptNotebookAssociation(
				Handle,

				NormalizeURI(URIRaw),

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

	// Renderer-side tool selection changed for an in-flight chat request
	// (`ExtHostChatAgents2.$setRequestTools(requestId, tools)`).
	ExtHostChatAgents2$setRequestTools: {
		Kind: "Notification",

		Proxy: "$setRequestTools",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? "";

			const Tools = ProviderArgumentOf(Payload, 1, "tools") ?? {};

			await ProxyOf(State, "ExtHostChatAgents2").$setRequestTools(
				RequestID,

				Tools,
			);

			return undefined;
		},

		Shape: "ExtHostChatAgents2",
	},

	// Renderer-side yield request for an in-flight chat request
	// (`ExtHostChatAgents2.$setYieldRequested(requestId, value)`).
	ExtHostChatAgents2$setYieldRequested: {
		Kind: "Notification",

		Proxy: "$setYieldRequested",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? "";

			const Value = ProviderArgumentOf(Payload, 1, "value") ?? false;

			ProxyOf(State, "ExtHostChatAgents2").$setYieldRequested(
				RequestID,

				Value,
			);

			return undefined;
		},

		Shape: "ExtHostChatAgents2",
	},

	ExtHostChatProvider$acceptResponseDone: {
		Kind: "Notification",

		Proxy: "$acceptResponseDone",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const Error = ProviderArgumentOf(Payload, 1, "error");

			await ProxyOf(State, "ExtHostChatProvider").$acceptResponseDone(
				RequestID,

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
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChunkRaw = ProviderArgumentOf(Payload, 1, "chunk");

			const Chunk =
				ChunkRaw && typeof ChunkRaw === "object" && "value" in ChunkRaw
					? ChunkRaw
					: { value: ProviderArrayOf(ChunkRaw) };

			await ProxyOf(State, "ExtHostChatProvider").$acceptResponsePart(
				RequestID,

				Chunk,
			);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$cancelLanguageModelChatRequest: {
		Kind: "Notification",

		Proxy: "$cancelLanguageModelChatRequest",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			ProxyOf(
				State,

				"ExtHostChatProvider",
			).$cancelLanguageModelChatRequest(RequestID);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostNotebook$acceptDocumentAndEditorsDelta: NotebookDeltaRoute(),

	ExtHostNotebookDocuments$acceptDirtyStateChanged: {
		Kind: "Notification",

		Proxy: "$acceptDirtyStateChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const URIRaw = ProviderArgumentOf(Payload, 0, "uri");

			const IsDirty = ProviderArgumentOf(Payload, 1, "isDirty") ?? false;

			ProxyOf(State, "ExtHostNotebookDocuments").$acceptDirtyStateChanged(
				NormalizeURI(URIRaw),

				IsDirty,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookDocuments",
	},

	ExtHostNotebookDocuments$acceptModelChanged: {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const URIRaw = ProviderArgumentOf(Payload, 0, "uri");

			const EventRaw = ProviderArgumentOf(Payload, 1, "event") ?? {};

			const Event =
				EventRaw && typeof EventRaw === "object" && "value" in EventRaw
					? EventRaw
					: { value: EventRaw };

			const IsDirty = ProviderArgumentOf(Payload, 2, "isDirty") ?? false;

			const NewMetadata = ProviderArgumentOf(Payload, 3, "newMetadata");

			ProxyOf(State, "ExtHostNotebookDocuments").$acceptModelChanged(
				NormalizeURI(URIRaw),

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
			const URIRaw = ProviderArgumentOf(Payload, 0, "uri");

			ProxyOf(State, "ExtHostNotebookDocuments").$acceptModelSaved(
				NormalizeURI(URIRaw),
			);

			return undefined;
		},

		Shape: "ExtHostNotebookDocuments",
	},

	ExtHostNotebookEditors$acceptEditorPropertiesChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const ID = ProviderArgumentOf(Payload, 0, "id") ?? "";

			const Data = ProviderArgumentOf(Payload, 1, "data") ?? {};

			ProxyOf(
				State,

				"ExtHostNotebookEditors",
			).$acceptEditorPropertiesChanged(ID, Data);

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

			ProxyOf(State, "ExtHostNotebookEditors").$acceptEditorViewColumns(
				Data,
			);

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

			const EditorID = ProviderArgumentOf(Payload, 1, "editorId") ?? "";

			const Message = ProviderArgumentOf(Payload, 2, "message");

			ProxyOf(
				State,

				"ExtHostNotebookKernels",
			).$acceptKernelMessageFromRenderer(
				Handle,

				EditorID,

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

			const URIRaw = ProviderArgumentOf(Payload, 1, "uri");

			const Value = ProviderArgumentOf(Payload, 2, "value") ?? false;

			ProxyOf(State, "ExtHostNotebookKernels").$acceptNotebookAssociation(
				Handle,

				NormalizeURI(URIRaw),

				Value,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},
};

export default ProviderNotificationRoutes;
