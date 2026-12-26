/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleTabGroupUpdate.ts: HandleTabGroupUpdate.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleTabGroupUpdate
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import NormalizeTabGroup from "../../../Normalize/Tab/Function/NormalizeTabGroup.js";

import TabGroupDTOOf from "../../../Normalize/Tab/Function/TabGroupDTOOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTabGroupUpdate`. */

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
		Raw.groupDto &&
		typeof Raw.groupDto === "object"
	) {
		Raw = Raw.groupDto;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupIDRaw = Raw.groupId ?? Raw.id;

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

	const Index = Flow.TabGroups.findIndex(
		(Group) => Group.GroupID === GroupID,
	);

	if (Index < 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupID}`,
		);
	}

	const Existing = Flow.TabGroups[Index];

	const Normalized = NormalizeTabGroup(Raw, Index, Flow, Method, Existing);

	Normalized.GroupID = GroupID;

	// Vanilla `$acceptTabGroupUpdate` only replaces the group-level DTO
	// (`acceptGroupDtoUpdate`); tab membership is owned by tab operations and
	// full-model resyncs, so keep the mirrored tabs unchanged here.
	if (Existing) Normalized.Tabs = Existing.Tabs;

	if (Normalized.IsActive) {
		for (const Group of Flow.TabGroups) {
			if (Group.GroupID !== GroupID) Group.IsActive = false;
		}
	} else if (
		!Flow.TabGroups.some(
			(Group) => Group.GroupID !== GroupID && Group.IsActive,
		)
	) {
		// Vanilla `$acceptTabGroupUpdate` only changes `_activeGroupId` when
		// the update carries `isActive: true`; a `false` update for the active
		// group therefore leaves it as the active group.
		Normalized.IsActive = true;
	}

	Flow.TabGroups[Index] = Normalized;

	await ProxyOf(State, "ExtHostEditorTabs").$acceptTabGroupUpdate(
		TabGroupDTOOf(Normalized),
	);
};
