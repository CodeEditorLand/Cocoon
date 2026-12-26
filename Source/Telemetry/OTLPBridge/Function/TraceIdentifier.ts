/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/TraceIdentifier.ts: process-wide OTLP trace ID.
 *
 * @module Telemetry/OTLPBridge/Function/TraceIdentifier
 */

import RandomHex from "./RandomHex.js";

import State from "../Value/State.js";

/** Returns the process-wide 32-hex-character trace ID, generating it on first call. */
export default (): string => {

	if (!State.TraceIdentifierCached)

		State.TraceIdentifierCached = RandomHex(16);

	return State.TraceIdentifierCached;
};
