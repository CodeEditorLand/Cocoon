/**
 * # Cocoon/Source/Protocol/Reply/Value/ReplyState.ts: mutable reply-routing state for one ext-host session generation.
 *
 * @module Protocol/Reply/Value/ReplyState
 */

import {
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import type { ExtHostRequestContext } from "../Interface/ExtHostRequestContext.js";

import type { PendingRendererReply } from "../Interface/PendingRendererReply.js";

import DefaultRendererReplyTimeoutMs from "./DefaultRendererReplyTimeoutMs.js";

/** Mutable module state shared by the reply-routing leaves. */
export interface ReplyRoutingState {

	Generation: number;

	Current: ExtHostRequestContext | undefined;

	Pending: Map<number, PendingRendererReply>;

	Owned: Map<number, number>;

	Forwarded: Set<number>;

	ShapeByRPCID: Map<number, string>;

	RendererRelayAvailable: boolean;

	Clock: Clock;

	TimeoutMs: number;
}

const State: ReplyRoutingState = {

	Clock: SystemClock,

	Current: undefined,

	Forwarded: new Set(),

	Generation: 1,

	Owned: new Map(),

	Pending: new Map(),

	RendererRelayAvailable: false,

	ShapeByRPCID: new Map(),

	TimeoutMs: DefaultRendererReplyTimeoutMs,
};

export default State;
