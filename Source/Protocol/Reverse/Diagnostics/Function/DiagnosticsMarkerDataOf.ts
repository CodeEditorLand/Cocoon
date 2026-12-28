/**
 * # Cocoon/Source/Protocol/Reverse/Diagnostics/Function/DiagnosticsMarkerDataOf.ts: DiagnosticsMarkerDataOf.
 *
 * @module Protocol/Reverse/Diagnostics/Function/DiagnosticsMarkerDataOf
 */

import { NormalizeURI } from "../../../InitData.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import MarkerDTOOf from "./MarkerDTOOf.js";

/** Builds vanilla `$acceptMarkersChange` data from a diagnostics payload. */

export default (Payload: any): any[] => {

	let Record: any;

	let RawEntries: any[] | undefined;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		const LooksLikeSinglePair =
			Payload.length === 2 &&
			(typeof First === "string" ||
				(First &&
					typeof First === "object" &&
					!Array.isArray(First) &&
					typeof First.scheme === "string")) &&
			(Array.isArray(Payload[1]) ||
				Payload[1] === null ||
				Payload[1] === undefined);

		if (
			Payload.length === 1 &&
			First &&
			typeof First === "object" &&
			!Array.isArray(First) &&
			(First.entries !== undefined ||
				First.uris !== undefined ||
				First.URIs !== undefined ||
				First.changedURIs !== undefined ||
				First.data !== undefined ||
				First.markers !== undefined ||
				First.changes !== undefined)
		) {
			Record = First;
		} else if (LooksLikeSinglePair) {
			RawEntries = [Payload];
		} else {
			RawEntries = Payload;
		}
	} else if (Payload && typeof Payload === "object") {
		Record = Payload;
	} else {
		return [];
	}

	if (Record) {
		RawEntries = Array.isArray(Record.entries)

			? Record.entries
			: Array.isArray(Record.data)

				? Record.data
				: Array.isArray(Record.markers)

					? Record.markers
					: Array.isArray(Record.changes)

						? Record.changes
						: Array.isArray(Record.changedURIs)

							? Record.changedURIs
							: undefined;
	}

	const Order: string[] = [];

	const ByURI = new Map<string, any>();

	const Push = (URIRaw: any, MarkersRaw: any) => {
		const URI = NormalizeURI(URIRaw);

		if (
			!URI ||
			typeof URI.scheme !== "string" ||
			typeof URI.path !== "string"
		) {
			return;
		}

		const Markers = (Array.isArray(MarkersRaw) ? MarkersRaw : [])
			.map(MarkerDTOOf)
			.filter(Boolean);

		const Key = DocumentKeyOf(URI);

		if (!ByURI.has(Key)) Order.push(Key);

		// Last marker set for a URI wins; keep one pair per changed URI so
		// `onDidChangeDiagnostics` fires once per URI.
		ByURI.set(Key, [URI, Markers]);
	};

	if (RawEntries) {
		for (const Entry of RawEntries) {
			let URIRaw: any;

			let MarkersRaw: any;

			if (Array.isArray(Entry)) {
				URIRaw = Entry[0];

				MarkersRaw = Entry[1];
			} else if (Entry && typeof Entry === "object") {
				URIRaw = Entry.uri ?? Entry.resource ?? Entry.uriComponents;

				MarkersRaw = Entry.markers ?? Entry.diagnostics;
			}

			Push(URIRaw, MarkersRaw);
		}
	}

	if (Order.length === 0 && Record) {
		const URIs = Array.isArray(Record.uris)

			? Record.uris
			: Array.isArray(Record.URIs)

				? Record.URIs
				: [];

		for (const Raw of URIs) {
			Push(Raw, []);
		}
	}

	return Order.map((Key) => ByURI.get(Key));
};
