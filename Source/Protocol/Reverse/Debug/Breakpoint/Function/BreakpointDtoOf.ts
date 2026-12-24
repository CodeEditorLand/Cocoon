/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDtoOf.ts: BreakpointDtoOf.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDtoOf
 */

import { NormalizeUri } from "../../../../InitData.js";

import BreakpointIdOf from "./BreakpointIdOf.js";

/** Normalizes one breakpoint record to the vanilla `IBreakpointDTO` shape. */

export default (Raw: any): any => {
	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) return undefined;

	const Id = BreakpointIdOf(Raw);

	if (!Id) return undefined;

	const TypeRaw =
		typeof Raw.type === "string"
			? Raw.type
			: typeof Raw.kind === "string"
				? Raw.kind
				: "";

	const Type = TypeRaw.toLowerCase();

	const Enabled = typeof Raw.enabled === "boolean" ? Raw.enabled : true;

	const Out: any = { enabled: Enabled, id: Id };

	if (typeof Raw.condition === "string") Out.condition = Raw.condition;

	if (typeof Raw.hitCondition === "string") {
		Out.hitCondition = Raw.hitCondition;
	}

	if (typeof Raw.logMessage === "string") Out.logMessage = Raw.logMessage;

	if (typeof Raw.mode === "string") Out.mode = Raw.mode;

	if (
		Type === "function" ||
		typeof Raw.functionName === "string" ||
		(Type === "" &&
			typeof Raw.name === "string" &&
			Raw.uri === undefined &&
			Raw.location === undefined &&
			Raw.line === undefined &&
			Raw.lineNumber === undefined &&
			Raw.dataId === undefined &&
			Raw.src === undefined)
	) {
		Out.type = "function";

		Out.functionName =
			typeof Raw.functionName === "string"
				? Raw.functionName
				: typeof Raw.name === "string"
					? Raw.name
					: "";

		return Out;
	}

	if (Type === "data" || Raw.dataId !== undefined || Raw.src !== undefined) {
		Out.type = "data";

		const DataIdRaw =
			Raw.dataId ??
			Raw.src?.dataId ??
			Raw.src?.address ??
			Raw.src?.variable;

		Out.dataId =
			typeof DataIdRaw === "string"
				? DataIdRaw
				: DataIdRaw !== undefined && DataIdRaw !== null
					? String(DataIdRaw)
					: "";

		Out.label =
			typeof Raw.label === "string"
				? Raw.label
				: typeof Raw.description === "string"
					? Raw.description
					: "";

		Out.canPersist = Raw.canPersist === true;

		if (typeof Raw.accessType === "string") {
			Out.accessType = Raw.accessType;
		}

		return Out;
	}

	const Uri = NormalizeUri(
		Raw.uri ?? Raw.resource ?? Raw.location?.uri ?? Raw.source?.uri,
	);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return undefined;
	}

	let Line = 0;

	let Character = 0;

	if (typeof Raw.line === "number" && Number.isFinite(Raw.line)) {
		Line = Math.max(0, Math.floor(Raw.line));
	} else if (
		typeof Raw.lineNumber === "number" &&
		Number.isFinite(Raw.lineNumber)
	) {
		Line = Math.max(0, Math.floor(Raw.lineNumber) - 1);
	} else if (
		typeof Raw.location?.range?.start?.line === "number" &&
		Number.isFinite(Raw.location.range.start.line)
	) {
		Line = Math.max(0, Math.floor(Raw.location.range.start.line));
	}

	if (typeof Raw.character === "number" && Number.isFinite(Raw.character)) {
		Character = Math.max(0, Math.floor(Raw.character));
	} else if (typeof Raw.column === "number" && Number.isFinite(Raw.column)) {
		Character = Math.max(0, Math.floor(Raw.column) - 1);
	} else if (
		typeof Raw.location?.range?.start?.character === "number" &&
		Number.isFinite(Raw.location.range.start.character)
	) {
		Character = Math.max(
			0,

			Math.floor(Raw.location.range.start.character),
		);
	}

	Out.type = "source";

	Out.uri = Uri;

	Out.line = Line;

	Out.character = Character;

	return Out;
};
