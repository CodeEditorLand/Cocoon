/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/ReconnectionGraceMs.ts: reconnection grace window.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/ReconnectionGraceMs
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

/** Reads the reconnection grace window from the environment (ms). */
export default (Env: NodeJS.ProcessEnv = ReadEnvironment()): number => {

	const Raw = Env["VSCODE_RECONNECTION_GRACE_TIME"]?.trim();

	if (!Raw) return 0;

	const Value = Number(Raw);

	return Number.isInteger(Value) && Value >= 0 ? Value : 0;
};
