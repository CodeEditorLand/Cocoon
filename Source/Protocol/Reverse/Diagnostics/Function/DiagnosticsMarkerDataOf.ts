/**
 * # Cocoon/Source/Protocol/Reverse/Diagnostics/Function/DiagnosticsMarkerDataOf.ts: DiagnosticsMarkerDataOf.
 *
 * @module Protocol/Reverse/Diagnostics/Function/DiagnosticsMarkerDataOf
 */

import { NormalizeUri } from "../../../InitData.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import MarkerDtoOf from "./MarkerDtoOf.js";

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

		const LooksLikeLegacyRecord =
			Payload.length === 1 &&
			First &&
			typeof First === "object" &&
			!Array.isArray(First) &&
			(First.entries !== undefined ||
				First.uris !== undefined ||
				First.Uris !== undefined ||
				First.changedURIs !== undefined ||
				First.data !== undefined ||
				First.markers !== undefined ||
				First.changes !== undefined);

		if (LooksLikeLegacyRecord) {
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

	const ByUri = new Map<string, any>();

	const Push = (UriRaw: any, MarkersRaw: any) => {
		const Uri = NormalizeUri(UriRaw);

		if (
			!Uri ||
			typeof Uri.scheme !== "string" ||
			typeof Uri.path !== "string"
		) {
			return;
		}

		const Markers = (Array.isArray(MarkersRaw) ? MarkersRaw : [])
			.map(MarkerDtoOf)
			.filter(Boolean);

		const Key = DocumentKeyOf(Uri);

		if (!ByUri.has(Key)) Order.push(Key);

		// Last marker set for a URI wins; keep one pair per changed URI so
		// `onDidChangeDiagnostics` fires once per URI.
		ByUri.set(Key, [Uri, Markers]);
	};

	if (RawEntries) {
		for (const Entry of RawEntries) {
			let UriRaw: any;

			let MarkersRaw: any;

			if (Array.isArray(Entry)) {
				UriRaw = Entry[0];

				MarkersRaw = Entry[1];
			} else if (Entry && typeof Entry === "object") {
				UriRaw = Entry.uri ?? Entry.resource ?? Entry.uriComponents;

				MarkersRaw = Entry.markers ?? Entry.diagnostics;
			}

			Push(UriRaw, MarkersRaw);
		}
	}

	if (Order.length === 0 && Record) {
		const Uris = Array.isArray(Record.uris)
			? Record.uris
			: Array.isArray(Record.Uris)
				? Record.Uris
				: [];

		for (const Raw of Uris) {
			Push(Raw, []);
		}
	}

	return Order.map((Key) => ByUri.get(Key));
};
