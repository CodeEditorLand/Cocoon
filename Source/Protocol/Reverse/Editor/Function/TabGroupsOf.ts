/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/TabGroupsOf.ts: TabGroupsOf.
 *
 * @module Protocol/Reverse/Editor/Function/TabGroupsOf
 */

import { NormalizeUri } from "../../../InitData.js";

/** Builds vanilla `ITabGroup` DTOs from Mountain's `{ groups }` snapshot. */

export default (Payload: any): any[] => {
	const Record = Array.isArray(Payload) ? { groups: Payload } : Payload;

	const Groups = Record && Array.isArray(Record.groups) ? Record.groups : [];

	const Out = Groups.map((Group: any, Index: number) => {
		const GroupId = String(Group?.id ?? Group?.groupId ?? Index);

		const Tabs = (Array.isArray(Group?.tabs) ? Group.tabs : []).map(
			(Tab: any, TabIndex: number) => {
				const Uri = NormalizeUri(Tab?.uri ?? Tab?.resource);

				const HasUri =
					Uri &&
					typeof Uri.scheme === "string" &&
					typeof Uri.path === "string";

				return {
					id: String(Tab?.id ?? `${GroupId}:${TabIndex}`),

					input: HasUri ? { kind: 1, uri: Uri } : { kind: 0 },

					isActive: Tab?.isActive === true,

					isDirty: Tab?.isDirty === true,

					isPinned: Tab?.isPinned === true,

					isPreview: Tab?.isPreview === true,

					label: typeof Tab?.label === "string" ? Tab.label : "",
				};
			},
		);

		const ViewColumnRaw = Group?.viewColumn;

		return {
			groupId: GroupId,

			isActive: Group?.isActive === true,

			tabs: Tabs,

			viewColumn:
				typeof ViewColumnRaw === "number" &&
				Number.isFinite(ViewColumnRaw) &&
				ViewColumnRaw >= 1
					? Math.floor(ViewColumnRaw) - 1
					: Index,
		};
	});

	if (Out.length > 0 && !Out.some((Group: any) => Group.isActive)) {
		Out[0].isActive = true;
	}

	return Out;
};
