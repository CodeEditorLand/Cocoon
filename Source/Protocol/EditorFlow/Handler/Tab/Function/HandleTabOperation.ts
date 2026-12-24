/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleTabOperation.ts: HandleTabOperation.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleTabOperation
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

import MergeTabRaw from "../../../Normalize/Tab/Function/MergeTabRaw.js";

import NormalizeTabDto from "../../../Normalize/Tab/Function/NormalizeTabDto.js";

import NormalizeTabOperationKind from "../../../Normalize/Tab/Function/NormalizeTabOperationKind.js";

import TabDtoOf from "../../../Normalize/Tab/Function/TabDtoOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import TabOperationKind from "../../../State/Value/TabOperationKind.js";

/** Handles `$acceptTabOperation`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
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
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:payload`,
		);
	}

	const Kind = NormalizeTabOperationKind(Raw.kind, Method);

	const GroupIdRaw = Raw.groupId ?? Raw.group;

	if (
		GroupIdRaw === undefined ||
		GroupIdRaw === null ||
		String(GroupIdRaw).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupId = String(GroupIdRaw);

	const Flow = EditorFlowStateOf(State);

	const GroupIndex = Flow.TabGroups.findIndex(
		(Group) => Group.GroupId === GroupId,
	);

	if (GroupIndex < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const Group = Flow.TabGroups[GroupIndex];

	if (!Group) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const IndexRaw = Raw.index;

	if (
		typeof IndexRaw !== "number" ||
		!Number.isFinite(IndexRaw) ||
		IndexRaw < 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
		);
	}

	const Index = Math.floor(IndexRaw);

	let TabRaw: any = Raw.tabDto ?? Raw.tab;

	let ExistingTab: EditorFlowTab | undefined;

	if (Kind === TabOperationKind.Close) {
		if (Index >= Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Index];

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else if (Kind === TabOperationKind.Update) {
		const TabIdRaw = TabRaw?.id;

		if (TabIdRaw !== undefined) {
			ExistingTab = Group.Tabs.find((Tab) => Tab.Id === String(TabIdRaw));
		}

		if (!ExistingTab && Index < Group.Tabs.length) {
			ExistingTab = Group.Tabs[Index];
		}

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${String(TabIdRaw ?? Index)}`,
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
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		if (Index > Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Math.floor(OldIndexRaw)];

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else {
		if (Index > Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		if (!TabRaw || typeof TabRaw !== "object") {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingTab:${Method}`,
			);
		}
	}

	const UsedIds = new Set<string>();

	for (const Tab of Group.Tabs) {
		if (
			Kind === TabOperationKind.Update &&
			ExistingTab &&
			Tab.Id === ExistingTab.Id
		) {
			continue;
		}

		UsedIds.add(Tab.Id);
	}

	let OperationTab: EditorFlowTab;

	if (Kind === TabOperationKind.Move || Kind === TabOperationKind.Close) {
		OperationTab = ExistingTab as EditorFlowTab;
	} else {
		OperationTab = NormalizeTabDto(
			Kind === TabOperationKind.Update && ExistingTab
				? MergeTabRaw(TabRaw, ExistingTab)
				: TabRaw,

			Group,

			Index,

			Flow,

			Method,

			UsedIds,
		);

		if (Kind === TabOperationKind.Update && ExistingTab) {
			OperationTab.Id = ExistingTab.Id;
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
		const OldIndex = Math.floor(Raw.oldIndex);

		const [Moved] = Group.Tabs.splice(OldIndex, 1);

		if (!Moved) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		Group.Tabs.splice(Index, 0, Moved);
	} else {
		const Position = Group.Tabs.findIndex(
			(Tab) => Tab.Id === OperationTab.Id,
		);

		if (Position < 0) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${OperationTab.Id}`,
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
		groupId: GroupId,

		index: Index,

		kind: Kind,

		tabDto: TabDtoOf(OperationTab),
	};

	if (Kind === TabOperationKind.Move) {
		Operation.oldIndex = Math.floor(Raw.oldIndex);
	}

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptTabOperation(Operation);
});
