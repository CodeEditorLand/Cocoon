/**
 * # Cocoon/Source/Protocol/Reverse/Diagnostics/Function/MarkerDTOOf.ts: MarkerDTOOf.
 *
 * @module Protocol/Reverse/Diagnostics/Function/MarkerDTOOf
 */

import { NormalizeURI } from "../../../InitData.js";

/** Sanitizes one Mountain marker DTO into the vanilla `IMarkerData` fields. */

export default (Marker: any): any => {

	if (!Marker || typeof Marker !== "object" || Array.isArray(Marker)) {
		return undefined;
	}

	const NumberOr = (Value: any, Fallback: number): number =>
		typeof Value === "number" && Number.isFinite(Value) ? Value : Fallback;

	const Message = typeof Marker.message === "string" ? Marker.message : "";

	if (Message.length === 0) {
		// Vanilla `Diagnostic.to` constructs `new types.Diagnostic(range,
		// message)` and throws on an empty message; skip the malformed marker
		// instead of breaking the whole `$acceptMarkersChange` batch.
		return undefined;
	}

	const Out: any = {
		endColumn: NumberOr(Marker.endColumn, 1),

		endLineNumber: NumberOr(Marker.endLineNumber, 1),

		message: Message,

		severity: NumberOr(Marker.severity, 8),

		startColumn: NumberOr(Marker.startColumn, 1),

		startLineNumber: NumberOr(Marker.startLineNumber, 1),
	};

	if (typeof Marker.source === "string") Out.source = Marker.source;

	if (typeof Marker.code === "string" || typeof Marker.code === "number") {
		Out.code = String(Marker.code);
	} else if (
		Marker.code !== undefined &&
		Marker.code !== null &&
		typeof Marker.code === "object"
	) {
		Out.code = Marker.code;
	}

	if (Array.isArray(Marker.tags)) {
		Out.tags = Marker.tags.filter(
			(Tag: any) => typeof Tag === "number" && Number.isFinite(Tag),
		);
	}

	if (Array.isArray(Marker.relatedInformation)) {
		const Related = Marker.relatedInformation
			.map((Info: any) => {
				if (!Info || typeof Info !== "object") return undefined;

				const Resource = NormalizeURI(Info.resource);

				const Entry: any = {
					endColumn: NumberOr(Info.endColumn, 1),

					endLineNumber: NumberOr(Info.endLineNumber, 1),

					message:
						typeof Info.message === "string" ? Info.message : "",

					startColumn: NumberOr(Info.startColumn, 1),

					startLineNumber: NumberOr(Info.startLineNumber, 1),
				};

				if (Resource && typeof Resource === "object") {
					Entry.resource = Resource;
				}

				return Entry;
			})
			.filter(Boolean);

		if (Related.length > 0) Out.relatedInformation = Related;
	}

	if (
		typeof Marker.modelVersionId === "number" &&
		Number.isFinite(Marker.modelVersionId)
	) {
		Out.modelVersionId = Marker.modelVersionId;
	} else if (
		typeof Marker.modelVersionID === "number" &&
		Number.isFinite(Marker.modelVersionID)
	) {
		Out.modelVersionId = Marker.modelVersionID;
	}

	return Out;
};
