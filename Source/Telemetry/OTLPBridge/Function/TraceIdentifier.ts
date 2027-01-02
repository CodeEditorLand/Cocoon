/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/TraceIdentifier.ts: process-wide OTLP trace ID.
 *
 * @module Telemetry/OTLPBridge/Function/TraceIdentifier
 */

import { NewTraceIdentifier } from "@codeeditorland/common/Target/Function/OTLP.js";

import State from "../Value/State.js";
import RandomHex from "./RandomHex.js";

/** Returns the process-wide 32-hex-character trace ID, generated on first call. */
export default (): string => {
	if (!State.TraceIdentifierCached)
		State.TraceIdentifierCached = NewTraceIdentifier(RandomHex);

	return State.TraceIdentifierCached;
};
