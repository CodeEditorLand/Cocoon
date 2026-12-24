/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/ApplyBreakpointDelta.ts: ApplyBreakpointDelta.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/ApplyBreakpointDelta
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import BreakpointDeltaOf from "./BreakpointDeltaOf.js";

/** Applies one normalized debug breakpoint delta to the ext host. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<undefined> => {
	const Delta = BreakpointDeltaOf(Payload, Method);

	if (!Delta) return undefined;

	const Debug = ProxyOf(State, "ExtHostDebugService");

	await Debug.$acceptBreakpointsDelta(Delta);

	return undefined;
});
