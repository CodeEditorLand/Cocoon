/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleTabGroupUpdate.ts: HandleTabGroupUpdate.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleTabGroupUpdate
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import NormalizeTabGroup from "../../../Normalize/Tab/Function/NormalizeTabGroup.js";

import TabGroupDtoOf from "../../../Normalize/Tab/Function/TabGroupDtoOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTabGroupUpdate`. */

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
		Raw.groupDto &&
		typeof Raw.groupDto === "object"
	) {
		Raw = Raw.groupDto;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupIdRaw = Raw.groupId ?? Raw.id;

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

	const Index = Flow.TabGroups.findIndex(
		(Group) => Group.GroupId === GroupId,
	);

	if (Index < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const Existing = Flow.TabGroups[Index];

	const Normalized = NormalizeTabGroup(Raw, Index, Flow, Method, Existing);

	Normalized.GroupId = GroupId;

	// Vanilla `$acceptTabGroupUpdate` only replaces the group-level DTO
	// (`acceptGroupDtoUpdate`); tab membership is owned by tab operations and
	// full-model resyncs, so keep the mirrored tabs unchanged here.
	if (Existing) Normalized.Tabs = Existing.Tabs;

	if (Normalized.IsActive) {
		for (const Group of Flow.TabGroups) {
			if (Group.GroupId !== GroupId) Group.IsActive = false;
		}
	} else if (
		!Flow.TabGroups.some(
			(Group) => Group.GroupId !== GroupId && Group.IsActive,
		)
	) {
		// Vanilla `$acceptTabGroupUpdate` only changes `_activeGroupId` when
		// the update carries `isActive: true`; a `false` update for the active
		// group therefore leaves it as the active group.
		Normalized.IsActive = true;
	}

	Flow.TabGroups[Index] = Normalized;

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptTabGroupUpdate(TabGroupDtoOf(Normalized));
});
