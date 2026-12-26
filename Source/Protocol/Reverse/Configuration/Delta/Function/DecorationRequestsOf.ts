/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/DecorationRequestsOf.ts: DecorationRequestsOf.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/DecorationRequestsOf
 */

import { NormalizeURI } from "../../../../InitData.js";

/** Extracts a decoration-provider batch from a `decorations.provide` payload. */

export default (
	Payload: any,
): {

	Handles: number[];

	Requests: Array<{ id: number; uri: any }>;
} => {

	const Requests = (
		Array.isArray(Payload)
			? Payload
			: Array.isArray(Payload?.requests)
				? Payload.requests
				: Array.isArray(Payload?.uris)
					? Payload.uris
					: Payload?.uri
						? [Payload]
						: ([] satisfies any[])
	)
		.map((Raw: any, Index: number) => {
			if (typeof Raw === "string") {
				return { id: Index, uri: NormalizeURI(Raw) };
			}

			return {
				id:
					typeof Raw?.id === "number" && Number.isFinite(Raw.id)

						? Raw.id
						: Index,

				uri: NormalizeURI(Raw?.uri ?? Raw?.resource ?? Raw),
			};
		})
		.filter(
			(Request: any) =>
				Request.uri &&
				typeof Request.uri === "object" &&
				typeof Request.uri.scheme === "string",
		);

	const Handles = (Array.isArray(Payload?.handles) ? Payload.handles : [])
		.map((Handle: any) =>
			typeof Handle === "number" ? Handle : Number(Handle),
		)
		.filter((Handle: number) => Number.isFinite(Handle));

	return { Handles, Requests };
};
