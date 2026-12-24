/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/RandomHex.ts: random hex string generator.
 *
 * @module Telemetry/OTLPBridge/Function/RandomHex
 */

import { randomBytes } from "node:crypto";

/** Returns `Bytes` random bytes as lowercase hex. */
export default (Bytes: number): string => randomBytes(Bytes).toString("hex");
