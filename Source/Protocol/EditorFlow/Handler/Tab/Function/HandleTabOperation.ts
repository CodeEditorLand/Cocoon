/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleTabOperation.ts: HandleTabOperation.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleTabOperation
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

import MergeTabRaw from "../../../Normalize/Tab/Function/MergeTabRaw.js";

import NormalizeTabDTO from "../../../Normalize/Tab/Function/NormalizeTabDTO.js";

import NormalizeTabOperationKind from "../../../Normalize/Tab/Function/NormalizeTabOperationKind.js";

import TabDTOOf from "../../../Normalize/Tab/Function/TabDTOOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import TabOperationKind from "../../../State/Value/TabOperationKind.js";

/** Handles `$acceptTabOperation`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.operation &&
		typeof Raw.operation === "object"
	) {
		Raw = Raw.operation;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:payload`,
		);
	}

	const Kind = NormalizeTabOperationKind(Raw.kind, Method);

	const GroupIDRaw = Raw.groupId ?? Raw.group;

	if (
		GroupIDRaw === undefined ||
		GroupIDRaw === null ||
		String(GroupIDRaw).length === 0
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupID = String(GroupIDRaw);

	const Flow = EditorFlowStateOf(State);

	const GroupIndex = Flow.TabGroups.findIndex(
		(Group) => Group.GroupID === GroupID,
	);

	if (GroupIndex < 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupID}`,
		);
	}

	const Group = Flow.TabGroups[GroupIndex];

	if (!Group) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupID}`,
		);
	}

	const IndexRaw = Raw.index;

	if (
		typeof IndexRaw !== "number" ||
		!Number.isFinite(IndexRaw) ||
		IndexRaw < 0
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
		);
	}

	const Index = Math.floor(IndexRaw);

	let TabRaw: any = Raw.tabDto ?? Raw.tab;

	let ExistingTab: EditorFlowTab | undefined;

	if (Kind === TabOperationKind.Close) {
		if (Index >= Group.Tabs.length) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Index];

		if (!ExistingTab) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else if (Kind === TabOperationKind.Update) {
		const TabIDRaw = TabRaw?.id;

		if (TabIDRaw !== undefined) {
			ExistingTab = Group.Tabs.find((Tab) => Tab.ID === String(TabIDRaw));
		}

		if (!ExistingTab && Index < Group.Tabs.length) {
			ExistingTab = Group.Tabs[Index];
		}

		if (!ExistingTab) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${String(TabIDRaw ?? Index)}`,
			);
		}

		TabRaw = MergeTabRaw(TabRaw, ExistingTab);
	} else if (Kind === TabOperationKind.Move) {
		const OldIndexRaw = Raw.oldIndex;

		if (
			typeof OldIndexRaw !== "number" ||
			!Number.isFinite(OldIndexRaw) ||
			OldIndexRaw < 0 ||
			OldIndexRaw >= Group.Tabs.length
		) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		if (Index > Group.Tabs.length) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Math.floor(OldIndexRaw)];

		if (!ExistingTab) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else {
		if (Index > Group.Tabs.length) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		if (!TabRaw || typeof TabRaw !== "object") {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:MissingTab:${Method}`,
			);
		}
	}

	const UsedIDs = new Set<string>();

	for (const Tab of Group.Tabs) {
		if (
			Kind === TabOperationKind.Update &&
			ExistingTab &&
			Tab.ID === ExistingTab.ID
		) {
			continue;
		}

		UsedIDs.add(Tab.ID);
	}

	let OperationTab: EditorFlowTab;

	if (Kind === TabOperationKind.Move || Kind === TabOperationKind.Close) {
		OperationTab = ExistingTab as EditorFlowTab;
	} else {
		OperationTab = NormalizeTabDTO(
			Kind === TabOperationKind.Update && ExistingTab
				? MergeTabRaw(TabRaw, ExistingTab)
				: TabRaw,

			Group,

			Index,

			Flow,

			Method,

			UsedIDs,
		);

		if (Kind === TabOperationKind.Update && ExistingTab) {
			OperationTab.ID = ExistingTab.ID;
		}
	}

	if (Kind === TabOperationKind.Open) {
		Group.Tabs.splice(Index, 0, OperationTab);

		if (OperationTab.IsActive) {
			for (const Tab of Group.Tabs) {
				if (Tab !== OperationTab) Tab.IsActive = false;
			}
		}
	} else if (Kind === TabOperationKind.Close) {
		const Removed = Group.Tabs.splice(Index, 1)[0];

		if (Removed && Removed.IsActive) {
			for (const Tab of Group.Tabs) Tab.IsActive = false;
		}
	} else if (Kind === TabOperationKind.Move) {
		const [Moved] = Group.Tabs.splice(Math.floor(Raw.oldIndex), 1);

		if (!Moved) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		Group.Tabs.splice(Index, 0, Moved);
	} else {
		const Position = Group.Tabs.findIndex(
			(Tab) => Tab.ID === OperationTab.ID,
		);

		if (Position < 0) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${OperationTab.ID}`,
			);
		}

		Group.Tabs[Position] = OperationTab;

		if (OperationTab.IsActive) {
			for (const Tab of Group.Tabs) {
				if (Tab !== OperationTab) Tab.IsActive = false;
			}
		}
	}

	const Operation: any = {
		groupId: GroupID,

		index: Index,

		kind: Kind,

		tabDto: TabDTOOf(OperationTab),
	};

	if (Kind === TabOperationKind.Move) {
		Operation.oldIndex = Math.floor(Raw.oldIndex);
	}

	await ProxyOf(State, "ExtHostEditorTabs").$acceptTabOperation(Operation);
};
