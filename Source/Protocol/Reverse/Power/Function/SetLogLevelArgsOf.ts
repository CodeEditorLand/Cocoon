/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/SetLogLevelArgsOf.ts: SetLogLevelArgsOf.
 *
 * @module Protocol/Reverse/Power/Function/SetLogLevelArgsOf
 */

import { NormalizeUri } from "../../../InitData.js";

import LogLevelOf from "./LogLevelOf.js";

import PowerArgumentOf from "./PowerArgumentOf.js";

/** Builds `$setLogLevel(logLevel, resource?)` arguments. */

export default (Payload: any): unknown[] => {
	const Level = LogLevelOf(Payload);

	const ResourceRaw = PowerArgumentOf(Payload, 1, "resource");

	if (ResourceRaw === undefined || ResourceRaw === null) return [Level];

	const Resource = NormalizeUri(ResourceRaw);

	return Resource ? [Level, Resource] : [Level];
};
