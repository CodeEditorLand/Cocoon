/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelChangedRoute.ts: AcceptModelChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import ApplyDocumentChanges from "../../../../../Documents/Function/ApplyDocumentChanges.js";
import DocumentKeyOf from "../../../../../Documents/Function/DocumentKeyOf.js";
import ModelChangedOf from "../../../../../Documents/Function/ModelChangedOf.js";

/** Builds the `$acceptModelChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const { Event, URI } = ModelChangedOf(
				Payload,

				"$acceptModelChanged",
			);

			const Key = DocumentKeyOf(URI);

			const Previous = State.Documents.get(Key) ?? [];

			let Changes: any[] = Array.isArray(Event.changes)
				? Event.changes
				: [];

			if (typeof Event.content === "string" && Changes.length === 0) {
				Changes = [
					{
						range: {
							endColumn:
								(Previous.length > 0
									? (Previous[Previous.length - 1] ?? "")
									: ""
								).length + 1,

							endLineNumber: Math.max(1, Previous.length),

							startColumn: 1,

							startLineNumber: 1,
						},

						rangeLength: 0,

						rangeOffset: 0,

						text: Event.content,
					},
				];
			}

			const Events = { ...Event, changes: Changes };

			const IsDirty =
				typeof Event.isDirty === "boolean"
					? Event.isDirty
					: typeof Payload?.isDirty === "boolean"
						? Payload.isDirty
						: false;

			State.Documents.set(
				Key,

				ApplyDocumentChanges(Previous, Changes, Event.content),
			);

			await ProxyOf(State, "ExtHostDocuments").$acceptModelChanged(
				URI,

				Events,

				IsDirty,
			);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	};
};
