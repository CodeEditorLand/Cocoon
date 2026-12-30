/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Route/BuildEditorFlowRoutes.ts: BuildEditorFlowRoutes.
 *
 * @module Protocol/EditorFlow/Editor/Route/BuildEditorFlowRoutes
 */

import type ReverseRoute from "../../../Reverse/Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import HandleActiveEditorChanged from "../../Handler/Editor/Function/HandleActiveEditorChanged.js";

import HandleDiffInformationChanged from "../../Handler/Editor/Function/HandleDiffInformationChanged.js";

import HandleDocumentsAndEditorsDelta from "../../Handler/Editor/Function/HandleDocumentsAndEditorsDelta.js";

import HandleEditorDiffInformation from "../../Handler/Editor/Function/HandleEditorDiffInformation.js";

import HandleEditorPositionData from "../../Handler/Editor/Function/HandleEditorPositionData.js";

import HandleEditorPropertiesChanged from "../../Handler/Editor/Function/HandleEditorPropertiesChanged.js";

import HandleModelRemoved from "../../Handler/Editor/Function/HandleModelRemoved.js";

import HandleOptionsChanged from "../../Handler/Editor/Function/HandleOptionsChanged.js";

import HandleSelectionChanged from "../../Handler/Editor/Function/HandleSelectionChanged.js";

import HandleViewColumnChanged from "../../Handler/Editor/Function/HandleViewColumnChanged.js";

import HandleVisibleEditorsChanged from "../../Handler/Editor/Function/HandleVisibleEditorsChanged.js";

import HandleVisibleRangesChanged from "../../Handler/Editor/Function/HandleVisibleRangesChanged.js";

import HandleEditorTabModel from "../../Handler/Tab/Function/HandleEditorTabModel.js";

import HandleTabGroupUpdate from "../../Handler/Tab/Function/HandleTabGroupUpdate.js";

import HandleTabOperation from "../../Handler/Tab/Function/HandleTabOperation.js";

/** Builds the notification routes for the full-state editor/tab flow. */

export default (): Record<string, ReverseRoute> => {

	const Notification = (
		Shape: string,

		Proxy: string,

		Run: (Payload: any, State: ReverseState) => Promise<unknown> | unknown,
	): ReverseRoute => ({
		Kind: "Notification",

		Proxy,

		Run,

		Shape,
	});

	return {
		$acceptEditorTabModel: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(Payload, State, "$acceptEditorTabModel"),
		),

		$acceptEditorVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"$acceptEditorVisibleRangesChanged",
				),
		),

		// -----------------------------------------------------------------
		// Mountain legacy aliases.
		// -----------------------------------------------------------------
		$acceptModelAdded: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) => {
				return HandleDocumentsAndEditorsDelta(
					{
						addedDocuments: [
							Array.isArray(Payload) ? Payload[0] : Payload,
						],
					},

					State,

					"$acceptModelAdded",
				);
			},
		),

		$acceptModelRemoved: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleModelRemoved(Payload, State, "$acceptModelRemoved"),
		),

		$acceptTabGroupUpdate: Notification(
			"ExtHostEditorTabs",

			"$acceptTabGroupUpdate",

			(Payload: any, State: ReverseState) =>
				HandleTabGroupUpdate(
					Payload,

					State,

					"$acceptTabGroupUpdate",
				),
		),

		$acceptTabOperation: Notification(
			"ExtHostEditorTabs",

			"$acceptTabOperation",

			(Payload: any, State: ReverseState) =>
				HandleTabOperation(Payload, State, "$acceptTabOperation"),
		),

		$acceptTabsChanged: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(Payload, State, "$acceptTabsChanged"),
		),

		$acceptTextEditorDiffInformationChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorDiffInformation",

			(Payload: any, State: ReverseState) =>
				HandleDiffInformationChanged(
					Payload,

					State,

					"$acceptTextEditorDiffInformationChanged",
				),
		),

		$acceptTextEditorOptionsChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleOptionsChanged(
					Payload,

					State,

					"$acceptTextEditorOptionsChanged",
				),
		),

		$acceptTextEditorViewColumnChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPositionData",

			(Payload: any, State: ReverseState) =>
				HandleViewColumnChanged(
					Payload,

					State,

					"$acceptTextEditorViewColumnChanged",
				),
		),

		$acceptVisibleEditorsChanged: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleVisibleEditorsChanged(
					Payload,

					State,

					"$acceptVisibleEditorsChanged",
				),
		),

		$acceptVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"$acceptVisibleRangesChanged",
				),
		),

		// -----------------------------------------------------------------
		// Vanilla workbench names (`ExtHost<Proxy>$<method>`).
		// -----------------------------------------------------------------
		ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleDocumentsAndEditorsDelta(
					Payload,

					State,

					"ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta",
				),
		),

		ExtHostEditorTabs$acceptEditorTabModel: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(
					Payload,

					State,

					"ExtHostEditorTabs$acceptEditorTabModel",
				),
		),

		ExtHostEditorTabs$acceptTabGroupUpdate: Notification(
			"ExtHostEditorTabs",

			"$acceptTabGroupUpdate",

			(Payload: any, State: ReverseState) =>
				HandleTabGroupUpdate(
					Payload,

					State,

					"ExtHostEditorTabs$acceptTabGroupUpdate",
				),
		),

		ExtHostEditorTabs$acceptTabOperation: Notification(
			"ExtHostEditorTabs",

			"$acceptTabOperation",

			(Payload: any, State: ReverseState) =>
				HandleTabOperation(
					Payload,

					State,

					"ExtHostEditorTabs$acceptTabOperation",
				),
		),

		ExtHostEditors$acceptEditorDiffInformation: Notification(
			"ExtHostEditors",

			"$acceptEditorDiffInformation",

			(Payload: any, State: ReverseState) =>
				HandleEditorDiffInformation(
					Payload,

					State,

					"ExtHostEditors$acceptEditorDiffInformation",
				),
		),

		ExtHostEditors$acceptEditorPositionData: Notification(
			"ExtHostEditors",

			"$acceptEditorPositionData",

			(Payload: any, State: ReverseState) =>
				HandleEditorPositionData(
					Payload,

					State,

					"ExtHostEditors$acceptEditorPositionData",
				),
		),

		ExtHostEditors$acceptEditorPropertiesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleEditorPropertiesChanged(
					Payload,

					State,

					"ExtHostEditors$acceptEditorPropertiesChanged",
				),
		),

		ExtHostEditors$acceptEditorVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"ExtHostEditors$acceptEditorVisibleRangesChanged",
				),
		),

		"window.didChangeActiveTextEditor": Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleActiveEditorChanged(
					Payload,

					State,

					"window.didChangeActiveTextEditor",
				),
		),

		"window.didChangeTextEditorSelection": Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleSelectionChanged(
					Payload,

					State,

					"window.didChangeTextEditorSelection",
				),
		),
	};
};
