/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Route/NotebookModelChangeRoute.ts: NotebookModelChangeRoute.
 *
 * @module Protocol/Reverse/Notebook/Route/NotebookModelChangeRoute
 */

import { NormalizeURI } from "../../../InitData.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ProviderArgumentOf from "../../Provider/Function/ProviderArgumentOf.js";

import NormalizeNotebookModelChangeEvents from "../Function/NormalizeNotebookModelChangeEvents.js";

import WrapSerializable from "../Serialization/Function/WrapSerializable.js";

/** Buffer-reviving override for `ExtHostNotebookDocuments$acceptModelChanged`. */

const NotebookModelChangeRoute: ReverseRoute = {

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

		const Wrapped = await WrapSerializable({
			rawEvents: await NormalizeNotebookModelChangeEvents(
				Source.rawEvents,
			),
			versionId:
				typeof Source.versionId === "number" ? Source.versionId : 0,
		});

		const IsDirty = ProviderArgumentOf(Payload, 2, "isDirty") ?? false;

		const NewMetadata = ProviderArgumentOf(Payload, 3, "newMetadata");

		ProxyOf(State, "ExtHostNotebookDocuments").$acceptModelChanged(
			NormalizeURI(UriRaw),

			Wrapped,

			IsDirty,

			NewMetadata,
		);

		return undefined;
	},

	Shape: "ExtHostNotebookDocuments",
};

export default NotebookModelChangeRoute;
