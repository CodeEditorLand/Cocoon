/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/WindowDidChangeActiveTextEditorRoute.ts: WindowDidChangeActiveTextEditorRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/WindowDidChangeActiveTextEditorRoute
 */

import SelectionDTOsOf from "../../../../../../EditorFlow/Normalize/Selection/Function/SelectionDTOsOf.js";
import { NormalizeURI } from "../../../../../../InitData.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EditorPositionOf from "../../../../../Editor/Function/EditorPositionOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";

/** Builds the `window.didChangeActiveTextEditor` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const URI = NormalizeURI(Record?.uri ?? Record?.resource);

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			if (!URI || typeof URI.scheme !== "string") {
				await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
					newActiveEditor: null,
				});

				return undefined;
			}

			const EditorID = await EnsureEditorForURI(
				State,

				URI,

				EditorPositionOf(Record),
			);

			if (EditorID === undefined) return undefined;

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				newActiveEditor: EditorID,
			});

			await ProxyOf(
				State,

				"ExtHostEditors",
			).$acceptEditorPropertiesChanged(EditorID, {
				selections: {
					selections: SelectionDTOsOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	};
};
