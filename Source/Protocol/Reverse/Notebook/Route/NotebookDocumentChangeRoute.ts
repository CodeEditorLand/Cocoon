/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Route/NotebookDocumentChangeRoute.ts: NotebookDocumentChangeRoute.
 *
 * @module Protocol/Reverse/Notebook/Route/NotebookDocumentChangeRoute
 */

import { NormalizeUri } from "../../../InitData.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ProviderArgumentOf from "../../Provider/Function/ProviderArgumentOf.js";

import NormalizeNotebookChangeEvents from "../Function/NormalizeNotebookChangeEvents.js";

import WrapSerializable from "../Serialization/Function/WrapSerializable.js";

/** Buffer-reviving override for `ExtHostNotebookDocuments$acceptModelChanged`. */

const NotebookDocumentChangeRoute: ReverseRoute = {
	Kind: "Notification",

	Proxy: "$acceptModelChanged",

	Run: async (Payload: any, State: ReverseState) => {
		const UriRaw = ProviderArgumentOf(Payload, 0, "uri");

		const EventRaw = ProviderArgumentOf(Payload, 1, "event") ?? {};

		const EventValue =
			EventRaw && typeof EventRaw === "object" && "value" in EventRaw
				? EventRaw.value
				: EventRaw;

		const Source =
			EventValue && typeof EventValue === "object" ? EventValue : {};

		const RawEvents = await NormalizeNotebookChangeEvents(Source.rawEvents);

		const VersionId =
			typeof Source.versionId === "number" ? Source.versionId : 0;

		const Wrapped = await WrapSerializable({
			rawEvents: RawEvents,
			versionId: VersionId,
		});

		const IsDirty = ProviderArgumentOf(Payload, 2, "isDirty") ?? false;

		const NewMetadata = ProviderArgumentOf(Payload, 3, "newMetadata");

		const Documents = ProxyOf(State, "ExtHostNotebookDocuments");

		Documents.$acceptModelChanged(
			NormalizeUri(UriRaw),

			Wrapped,

			IsDirty,

			NewMetadata,
		);

		return undefined;
	},

	Shape: "ExtHostNotebookDocuments",
};

export default NotebookDocumentChangeRoute;
