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

	/**
	 * Ext-host request IDs folded into one coalesced wire request, keyed by the
	 * base request ID; the renderer's reply for the base settles every folded
	 * wait through the same decoded envelope.
	 */
	Folded: Map<number, number[]>;

	Owned: Map<number, number>;

	Forwarded: Set<number>;

	ShapeByRPCID: Map<number, string>;

	RendererRelayAvailable: boolean;

	Clock: Clock;

	TimeoutMs: number;

	/** Ownership-routing counters for the current session generation. */
	Ownership: {
		/** Ext-host request frames relayed raw to the stock renderer. */
		RawRelayedFrames: number;

		/** Ext-host request frames withheld from the stock renderer. */
		WithheldFrames: number;

		/** Calls that actually entered the Mountain Relay transport. */
		MountainForwardedCalls: number;

		/** Stock-owned calls answered without entering the Mountain Relay transport. */
		StockShortCircuitedCalls: number;

	/** Stock-owned AwaitRenderer/RefuseNoRenderer calls refused because no renderer relay sink is attached or the route has no renderer sink. */
		NoRendererRefusals: number;
	};
}

const State: ReplyRoutingState = {
	Clock: SystemClock,

	Current: undefined,

	Folded: new Map(),

	Forwarded: new Set(),

	Generation: 1,

	Owned: new Map(),

	Ownership: {
		MountainForwardedCalls: 0,

		NoRendererRefusals: 0,

		RawRelayedFrames: 0,

		StockShortCircuitedCalls: 0,

		WithheldFrames: 0,
	},

	Pending: new Map(),

	RendererRelayAvailable: false,

	ShapeByRPCID: new Map(),

	TimeoutMs: DefaultRendererReplyTimeoutMs,
};

export default State;
