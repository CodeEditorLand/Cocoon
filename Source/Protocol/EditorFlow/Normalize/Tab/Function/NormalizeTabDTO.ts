/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabDTO.ts: NormalizeTabDTO.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabDTO
 */

import { NormalizeURI } from "../../../../InitData.js";

import type EditorFlowState from "../../../Contract/Interface/EditorFlowState.js";

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

import type EditorFlowTabGroup from "../../../Contract/Interface/EditorFlowTabGroup.js";

import TabInputKind from "../../../State/Value/TabInputKind.js";

import KeyOf from "../../../../Reverse/Documents/Function/DocumentKeyOf.js";

import NormalizeTabInput from "./NormalizeTabInput.js";

/** Normalizes one tab DTO (accepts Sky's `{ label, uri }` and vanilla DTOs). */

export default (
	Tab: any,

	Group: EditorFlowTabGroup,

	Index: number,

	Flow: EditorFlowState,

	Method: string,

	UsedIDs: Set<string>,
): EditorFlowTab => {

	const Raw =
		Tab && typeof Tab === "object" && !Array.isArray(Tab) ? Tab : {};

	const URI = NormalizeURI(Raw.uri ?? Raw.resource);

	const HasURI =
		URI &&
		typeof URI === "object" &&
		typeof URI.scheme === "string" &&
		typeof URI.path === "string";

	const RawInput = Raw.input !== undefined ? Raw.input : Raw.Input;

	const Input =
		RawInput !== undefined
			? NormalizeTabInput(RawInput, HasURI ? URI : undefined, Method)

			: HasURI
				? { kind: TabInputKind.TextInput, uri: URI }

				: { kind: TabInputKind.Unknown };

	const Label =
		typeof Raw.label === "string"
			? Raw.label
			: typeof Raw.Label === "string"
				? Raw.Label
				: "";

	const RawID = Raw.id !== undefined ? Raw.id : Raw.ID;

	let ID =
		typeof RawID === "string" && RawID.length > 0
			? RawID
			: typeof RawID === "number" && Number.isFinite(RawID)

				? String(RawID)

				: "";

	if (!ID) {
		ID = `${Group.GroupID}~${HasURI ? KeyOf(URI) : Label || String(Index)}`;
	}

	if (UsedIDs.has(ID)) ID = `${ID}~${Index}`;

	UsedIDs.add(ID);

	const RawIsActive =
		typeof Raw.isActive === "boolean"
			? Raw.isActive
			: typeof Raw.IsActive === "boolean"
				? Raw.IsActive
				: undefined;

	let IsActive = RawIsActive === true;

	if (RawIsActive === undefined && Group.IsActive && HasURI) {
		const ActiveID = Flow.ActiveEditor;

		if (ActiveID) {
			const Active = Flow.Editors.get(ActiveID);

			if (Active && Active.Key === KeyOf(URI)) IsActive = true;
		}
	}

	return {
		ID,

		Input,

		IsActive,

		IsDirty: Raw.isDirty === true || Raw.IsDirty === true,

		IsPinned: Raw.isPinned === true || Raw.IsPinned === true,

		IsPreview: Raw.isPreview === true || Raw.IsPreview === true,

		Label,
	};
};
