/**
 * # Cocoon/Source/Hooks/Telemetry/Function/LogEvent.ts: captures one MainContext telemetry event as a span.
 *
 * @module Hooks/Telemetry/Function/LogEvent
 */

import Active from "./Active.js";

import Span from "./Span.js";

import NowNano from "../../../Telemetry/OTLPBridge/Function/NowNano.js";

/** Captures one MainContext telemetry event as a span when active. */
export default (
	Surface: string,

	Method: string,

	Arguments: any[],
): void => {

	if (!Active()) return;

	const Now = NowNano();

	const EventName = typeof Arguments[0] === "string" ? Arguments[0] : Method;

	Span(`maincontext.${Method}`, Now, Now, [
		["event", EventName],

		["surface", Surface],

		["method", Method],

		["args", String(Arguments.length)],
	]);
};
