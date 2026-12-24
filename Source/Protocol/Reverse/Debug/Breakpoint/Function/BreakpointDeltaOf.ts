/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDeltaOf.ts: BreakpointDeltaOf.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDeltaOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import BreakpointDtosOf from "./BreakpointDtosOf.js";

import BreakpointIdOf from "./BreakpointIdOf.js";

/** Builds the vanilla `IBreakpointsDelta` for `$acceptBreakpointsDelta`. */

export default (Payload: any, Method: string): any => {
	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.delta &&
		typeof Raw.delta === "object" &&
		!Array.isArray(Raw.delta)
	) {
		Raw = Raw.delta;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidBreakpointDelta:${Method}`,
		);
	}

	const Added = BreakpointDtosOf(Raw.added ?? Raw.Added);

	const Changed = BreakpointDtosOf(Raw.changed ?? Raw.Changed);

	const Removed = (
		Array.isArray(Raw.removed)
			? Raw.removed
			: Array.isArray(Raw.Removed)
				? Raw.Removed
				: []
	)
		.map(BreakpointIdOf)
		.filter(Boolean);

	const Fallback =
		Added.length === 0 &&
		Changed.length === 0 &&
		Removed.length === 0 &&
		Array.isArray(Raw.breakpoints)
			? BreakpointDtosOf(Raw.breakpoints)
			: [];

	const Out: any = {};

	if (Added.length > 0 || Fallback.length > 0) {
		Out.added = Added.length > 0 ? Added : Fallback;
	}

	if (Changed.length > 0) Out.changed = Changed;

	if (Removed.length > 0) Out.removed = Removed;

	return Object.keys(Out).length > 0 ? Out : undefined;
};
