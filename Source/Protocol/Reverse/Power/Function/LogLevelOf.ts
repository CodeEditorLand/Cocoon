/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/LogLevelOf.ts: LogLevelOf.
 *
 * @module Protocol/Reverse/Power/Function/LogLevelOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import PowerArgumentOf from "./PowerArgumentOf.js";

/** Extracts the numeric VS Code `LogLevel` for `$setLogLevel`. */

export default (Payload: any): number => {
	const Raw =
		PowerArgumentOf(Payload, 0, "logLevel") ??
		PowerArgumentOf(Payload, 0, "level");

	const Level =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && Raw.length > 0
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Level)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingLogLevel:$setLogLevel",
		);
	}

	return Level;
};
