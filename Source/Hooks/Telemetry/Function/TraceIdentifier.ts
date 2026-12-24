/**
 * # Cocoon/Source/Hooks/Telemetry/Function/TraceIdentifier.ts: trace identifier forwarded from OTLPBridge.
 *
 * @module Hooks/Telemetry/Function/TraceIdentifier
 */

import TraceID from "../../../Telemetry/OTLPBridge/Function/TraceIdentifier.js";

/** Trace identifier forwarded from `OTLPBridge`. */
export default (): string => TraceID();
