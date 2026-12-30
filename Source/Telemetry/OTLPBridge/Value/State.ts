/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Value/State.ts: mutable OTLP exporter state.
 *
 * @module Telemetry/OTLPBridge/Value/State
 */

import Configuration from "./Configuration.js";

/** Mutable exporter state shared by the OTLP bridge leaves. */
const State: {

	OTLPAvailable: boolean;

	TraceIdentifierCached: string | undefined;
} = {

	// `Emit` is the real emission switch; `Pipe` is the OTLP endpoint
	// (default http://127.0.0.1:4318).
	OTLPAvailable: Configuration.Emit,

	TraceIdentifierCached: undefined,
};

export default State;
