/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/NowNano.ts: current time in Unix-epoch nanoseconds.
 *
 * @module Telemetry/OTLPBridge/Function/NowNano
 */

/** Returns the current Unix-epoch time in nanoseconds. */
export default (): bigint => BigInt(Date.now()) * 1_000_000n;
