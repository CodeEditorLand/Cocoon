/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/NowNano.ts: current time in Unix-epoch nanoseconds.
 *
 * @module Telemetry/OTLPBridge/Function/NowNano
 */

import { SystemClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { UnixNanoFromMilliseconds } from "@codeeditorland/common/Target/Function/OTLP.js";

/** Returns the current Unix-epoch time in nanoseconds. */
export default (): bigint => UnixNanoFromMilliseconds(SystemClock.WallMillis());
