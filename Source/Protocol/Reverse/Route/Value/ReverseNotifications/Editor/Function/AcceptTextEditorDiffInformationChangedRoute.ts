/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorDiffInformationChangedRoute.ts: AcceptTextEditorDiffInformationChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorDiffInformationChangedRoute
 */

import DiffLineChangeOf from "../../../../../../EditorFlow/Normalize/Selection/Function/DiffLineChangeOf.js";
import { NormalizeURI } from "../../../../../../InitData.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";

/** Builds the `$acceptTextEditorDiffInformationChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptEditorDiffInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const ModifiedURI = NormalizeURI(
				Record?.modifiedUri ?? Record?.modified ?? Record?.uri,
			);

			if (!ModifiedURI || typeof ModifiedURI.scheme !== "string") {
				return undefined;
			}

			const EditorID = await EnsureEditorForURI(State, ModifiedURI);

			if (EditorID === undefined) return undefined;

			const OriginalRaw = Record?.originalUri ?? Record?.original;

			const OriginalURI =
				OriginalRaw === undefined || OriginalRaw === null
					? undefined
					: NormalizeURI(OriginalRaw);

			const DiffInformation =
				!OriginalURI || typeof OriginalURI.scheme !== "string"
					? undefined
					: [
							{
								changes: (Array.isArray(Record?.changes)
									? Record.changes
									: []
								).map((Each: any) => DiffLineChangeOf(Each)),

								documentVersion:
									typeof Record?.documentVersion === "number"
										? Record.documentVersion
										: 0,

								modified: ModifiedURI,

								original: OriginalURI,
							},
						];

			await ProxyOf(State, "ExtHostEditors").$acceptEditorDiffInformation(
				EditorID,

				DiffInformation,
			);

			return undefined;
		},

		Shape: "ExtHostEditors",
	};
};
