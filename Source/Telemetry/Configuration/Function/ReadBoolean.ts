/**
 * # Cocoon/Source/Telemetry/Configuration/Function/ReadBoolean.ts: environment boolean reader.
 *
 * @module Telemetry/Configuration/Function/ReadBoolean
 */

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

/** Reads an environment boolean; only `false`, `0`, `off` and `""` are false. */
export default (Key: string, Fallback: boolean): boolean => {

	const Value = ReadEnvironmentText(Key);

	if (Value === undefined) return Fallback;

	return !["false", "0", "off", ""].includes(Value.trim().toLowerCase());
};
